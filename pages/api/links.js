import { kv } from '@vercel/kv';

function generateSlug(length = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < length; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const slugs = await kv.smembers('links:index');
    if (!slugs || slugs.length === 0) return res.status(200).json({ links: [] });
    const links = await Promise.all(slugs.map((slug) => kv.get(`link:${slug}`)));
    const cleaned = links.filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);
    return res.status(200).json({ links: cleaned });
  }

  if (req.method === 'POST') {
    const { destUrl, customSlug } = req.body || {};
    if (!destUrl || typeof destUrl !== 'string') {
      return res.status(400).json({ error: 'destUrl is required.' });
    }
    let normalizedUrl = destUrl.trim();
    if (!/^https?:\/\//i.test(normalizedUrl)) normalizedUrl = 'https://' + normalizedUrl;

    let slug = (customSlug || '').trim();
    if (slug) {
      if (!/^[a-zA-Z0-9-_]+$/.test(slug)) {
        return res.status(400).json({ error: 'Slug can only contain letters, numbers, - and _.' });
      }
      const existing = await kv.get(`link:${slug}`);
      if (existing) return res.status(409).json({ error: 'That slug is already taken.' });
    } else {
      slug = generateSlug();
      let attempts = 0;
      while (await kv.get(`link:${slug}`)) {
        slug = generateSlug();
        attempts++;
        if (attempts > 5) { slug = generateSlug(8); break; }
      }
    }

    const link = {
      slug,
      destUrl: normalizedUrl,
      createdAt: Date.now(),
      clicks: 0,
      active: true,
    };

    await kv.set(`link:${slug}`, link);
    await kv.sadd('links:index', slug);

    return res.status(201).json({ link });
  }

  if (req.method === 'DELETE') {
    const { slug } = req.body || {};
    if (!slug) return res.status(400).json({ error: 'slug is required.' });
    await kv.del(`link:${slug}`);
    await kv.srem('links:index', slug);
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'PATCH') {
    const { slug, active } = req.body || {};
    if (!slug) return res.status(400).json({ error: 'slug is required.' });
    const link = await kv.get(`link:${slug}`);
    if (!link) return res.status(404).json({ error: 'Link not found.' });
    link.active = !!active;
    await kv.set(`link:${slug}`, link);
    return res.status(200).json({ link });
  }

  res.setHeader('Allow', ['GET', 'POST', 'DELETE', 'PATCH']);
  return res.status(405).end(`Method ${req.method} not allowed`);
}
