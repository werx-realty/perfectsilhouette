// Order notifications: SMS via Twilio, email via Twilio SendGrid.
// Turns on automatically once these Vercel environment variables are set:
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM          (texting)
//   SENDGRID_API_KEY, EMAIL_FROM                                 (email)
//   SUPABASE_URL, SUPABASE_SERVICE_KEY                           (reads the real order so nobody can fake one)
//   OWNER_PHONE, OWNER_EMAIL (optional — otherwise taken from Admin → Settings → Notifications)

const env = process.env;
const hasSMS = () => !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM);
const hasEmail = () => !!(env.SENDGRID_API_KEY && env.EMAIL_FROM);
const hasDB = () => !!(env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY);

const money = c => '$' + ((c || 0) / 100).toFixed(2);
const fill = (tpl, o) => String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? '' : String(o[k])));
const e164 = p => { const d = String(p || '').replace(/\D/g, ''); if (!d) return ''; return d.length === 10 ? '+1' + d : d.length === 11 && d[0] === '1' ? '+' + d : '+' + d; };
const escHtml = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function db(path, opts = {}) {
  const r = await fetch(env.SUPABASE_URL + '/rest/v1/' + path, { ...opts, headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal', ...(opts.headers || {}) } });
  if (!r.ok) throw new Error('DB ' + r.status + ' ' + (await r.text()));
  return r.status === 204 ? null : r.json();
}
async function sendSMS(to, body) {
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(env.TWILIO_ACCOUNT_SID + ':' + env.TWILIO_AUTH_TOKEN).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: to, From: env.TWILIO_FROM, Body: body }) });
  if (!r.ok) throw new Error('Twilio ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
async function sendEmail(to, subject, text, html) {
  const r = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST', headers: { Authorization: 'Bearer ' + env.SENDGRID_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ personalizations: [{ to: [{ email: to }] }], from: { email: env.EMAIL_FROM, name: 'Perfect Silhouette' }, subject, content: [{ type: 'text/plain', value: text }, { type: 'text/html', value: html }] }) });
  if (!r.ok) throw new Error('SendGrid ' + r.status + ' ' + (await r.text()).slice(0, 200));
}

const DEFAULTS = {
  ownerSMS: true, ownerEmailOn: true, customerSMS: true, customerEmail: true,
  ownerSmsTpl: 'New order #{order} — {total} from {name} ({channel}). {items}',
  customerSmsTpl: 'Perfect Silhouette: thank you {first}! Order #{order} for {total} is confirmed. We will text you when it ships. Reply STOP to opt out.',
  customerEmailSubject: 'Your Perfect Silhouette order #{order}',
  customerEmailIntro: 'Thank you for your order, {first}! Here is your receipt. We will let you know when it ships.'
};

function emailHTML(o, intro, settings) {
  const rows = o.items.map(i => `<tr><td style="padding:6px 0">${escHtml(i.q + ' × ' + i.t)}<br><span style="color:#777;font-size:12px">${escHtml(i.o)}</span></td><td style="text-align:right">${money(i.p * i.q)}</td></tr>`).join('');
  return `<div style="font-family:Georgia,serif;max-width:560px;margin:auto;color:#25251f"><h1 style="font-weight:400">Perfect Silhouette</h1><p style="font-family:Arial;font-size:14px">${escHtml(intro)}</p>
  <table style="width:100%;font-family:Arial;font-size:14px;border-collapse:collapse">${rows}
  <tr><td colspan=2><hr style="border:0;border-top:1px solid #ddd"></td></tr>
  <tr><td>Subtotal</td><td style="text-align:right">${money(o.subtotal)}</td></tr>${o.discount ? `<tr><td>Discount</td><td style="text-align:right">−${money(o.discount)}</td></tr>` : ''}${o.tax ? `<tr><td>Tax</td><td style="text-align:right">${money(o.tax)}</td></tr>` : ''}${o.source === 'pos' ? '' : `<tr><td>Shipping</td><td style="text-align:right">${o.shipping ? money(o.shipping) : 'Free'}</td></tr>`}
  <tr><td><b>Total</b></td><td style="text-align:right"><b>${money(o.total)}</b></td></tr></table>
  <p style="font-family:Arial;font-size:12px;color:#777">Order #${escHtml(o.number || o.id)} · ${escHtml((settings && settings.phone) || '661-404-7417')} · ${escHtml((settings && settings.email) || 'info@perfect-silhouette.com')}</p></div>`;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ sms: hasSMS(), email: hasEmail(), db: hasDB() });
  if (req.method !== 'POST') return res.status(405).end();
  if (!hasSMS() && !hasEmail()) return res.status(200).json({ skipped: 'Twilio/email not set up yet' });
  if (!hasDB()) return res.status(200).json({ skipped: 'Database not connected yet' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const st = (await db('settings?id=eq.store&select=data', { headers: { Prefer: '' } }))[0];
    const settings = (st && st.data) || {};
    const N = { ...DEFAULTS, ...(settings.notify || {}) };
    const ownerPhone = e164(env.OWNER_PHONE || N.ownerPhone), ownerEmail = env.OWNER_EMAIL || N.ownerEmail || settings.email;

    // test message: only to the owner, only from a logged-in admin
    if (body.test) {
      const auth = (req.headers.authorization || '').replace('Bearer ', '');
      const u = await fetch(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + auth } });
      const user = u.ok ? await u.json() : null;
      const adm = user && user.email ? await db('admins?email=eq.' + encodeURIComponent(user.email.toLowerCase()) + '&select=email', { headers: { Prefer: '' } }) : [];
      if (!adm.length) return res.status(403).json({ error: 'Admins only' });
      const out = [];
      if (hasSMS() && ownerPhone) { await sendSMS(ownerPhone, 'Perfect Silhouette test text — notifications are working.'); out.push('sms'); }
      if (hasEmail() && ownerEmail) { await sendEmail(ownerEmail, 'Perfect Silhouette test email', 'Notifications are working.', '<p>Notifications are working.</p>'); out.push('email'); }
      return res.status(200).json({ sent: out });
    }

    if (!body.orderId) return res.status(400).json({ error: 'orderId required' });
    const rows = await db('orders?id=eq.' + encodeURIComponent(body.orderId) + '&select=data', { headers: { Prefer: '' } });
    if (!rows.length) return res.status(404).json({ error: 'Order not found' });
    const o = rows[0].data;
    if (o.notified) return res.status(200).json({ skipped: 'Already sent' });
    if (Date.now() - new Date(o.date).getTime() > 30 * 60 * 1000) return res.status(200).json({ skipped: 'Order too old' });

    const c = o.customer || {};
    const storeName = o.store ? (((settings.stores || []).find(s => s.id === o.store) || {}).name || o.store) : '';
    const vars = { order: o.number || o.id, total: money(o.total), name: ((c.first || '') + ' ' + (c.last || '')).trim() || 'Walk-in', first: c.first || 'there',
      channel: o.source === 'pos' ? 'in store · ' + storeName : o.source === 'tiktok' ? 'TikTok Shop' : 'online', items: o.items.map(i => i.q + '× ' + i.t + (i.o ? ' (' + i.o + ')' : '')).join(', ').slice(0, 300) };
    const sent = [], errors = [];
    const tryIt = async (label, fn) => { try { await fn(); sent.push(label); } catch (e) { errors.push(label + ': ' + e.message); } };

    if (N.ownerSMS && hasSMS() && ownerPhone) await tryIt('owner sms', () => sendSMS(ownerPhone, fill(N.ownerSmsTpl, vars)));
    if (N.ownerEmailOn !== false && hasEmail() && ownerEmail) await tryIt('owner email', () => sendEmail(ownerEmail, `New order #${vars.order} — ${vars.total}`, fill(N.ownerSmsTpl, vars), emailHTML(o, `New order from ${vars.name} (${vars.channel}). ${c.email || ''} ${c.phone || ''}`, settings)));
    if (N.customerSMS && hasSMS() && c.phone && o.smsOptIn) await tryIt('customer sms', () => sendSMS(e164(c.phone), fill(N.customerSmsTpl, vars)));
    if (N.customerEmail && hasEmail() && c.email) await tryIt('customer email', () => sendEmail(c.email, fill(N.customerEmailSubject, vars), fill(N.customerEmailIntro, vars), emailHTML(o, fill(N.customerEmailIntro, vars), settings)));

    o.notified = true;
    o.log = (o.log || []).concat({ t: new Date().toISOString(), m: sent.length ? 'Notifications sent: ' + sent.join(', ') : 'No notifications sent' }, ...errors.map(m => ({ t: new Date().toISOString(), m: 'Notification failed — ' + m })));
    await db('orders?id=eq.' + encodeURIComponent(o.id), { method: 'PATCH', body: JSON.stringify({ data: o }) });
    return res.status(200).json({ sent, errors });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};
