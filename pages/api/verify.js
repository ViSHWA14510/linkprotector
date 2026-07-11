import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end('Method not allowed');
  }

  const { token, slug } = req.body || {};
  if (!token || !slug) {
    return res.status(400).json({ error: 'token and slug are required.' });
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return res.status(500).json({ error: 'Server is missing TURNSTILE_SECRET_KEY.' });
  }

  const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      secret,
      response: token,
      remoteip: req.headers['x-forwarded-for'] || '',
    }),
  });
  const verifyData = await verifyRes.json();

  if (!verifyData.success) {
    return res.status(403).json({ error: 'Verification failed.' });
  }

  const link = await kv.get(`link:${slug}`);
  if (!link || !link.active) {
    return res.status(404).json({ error: 'Link not found or inactive.' });
  }

  link.clicks = (link.clicks || 0) + 1;
  await kv.set(`link:${slug}`, link);

  return res.status(200).json({ destUrl: link.destUrl });
}
