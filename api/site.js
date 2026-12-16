// Published website settings (Website Editor) stored in Vercel Blob.
// GET  -> latest published settings (anyone)
// POST -> publish settings (needs x-site-key = SITE_ADMIN_KEY)
const { put, list, del } = require('@vercel/blob');
const newest = b => b.sort((a, c) => new Date(c.uploadedAt) - new Date(a.uploadedAt));
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type,x-site-key');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const { blobs } = await list({ prefix: 'site/settings-' });
      if (!blobs.length) return res.status(200).json({});
      const r = await fetch(newest(blobs)[0].url, { cache: 'no-store' });
      return res.status(200).json(await r.json());
    }
    if (req.method === 'POST') {
      if (!process.env.SITE_ADMIN_KEY || req.headers['x-site-key'] !== process.env.SITE_ADMIN_KEY) return res.status(401).json({ error: 'Wrong site password' });
      const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
      const b = await put('site/settings-' + Date.now() + '.json', body, { access: 'public', contentType: 'application/json', addRandomSuffix: false });
      const { blobs } = await list({ prefix: 'site/settings-' });
      const old = newest(blobs).slice(5).map(x => x.url);
      if (old.length) await del(old);
      return res.status(200).json({ ok: true, url: b.url });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
