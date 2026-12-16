// Image upload for the Website Editor (Vercel Blob). Needs x-site-key.
const { put } = require('@vercel/blob');
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type,x-site-key');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.SITE_ADMIN_KEY || req.headers['x-site-key'] !== process.env.SITE_ADMIN_KEY) return res.status(401).json({ error: 'Wrong site password' });
  try {
    const chunks = []; for await (const c of req) chunks.push(c);
    const name = String(req.query.name || 'image.jpg').replace(/[^\w.-]/g, '');
    const b = await put('uploads/' + name, Buffer.concat(chunks), { access: 'public', contentType: req.headers['content-type'] || 'image/jpeg', addRandomSuffix: true });
    res.status(200).json({ url: b.url });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
module.exports.config = { api: { bodyParser: false } };
