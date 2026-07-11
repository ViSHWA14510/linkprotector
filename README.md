# Protected links

A dashboard for creating short links protected by Cloudflare Turnstile verification.
Visitors must pass a human check before being redirected to the real destination URL.

## What's included

- `pages/index.js` — dashboard UI to create, pause, and delete links
- `pages/[slug].js` — the public verification page visitors hit (e.g. `yourdomain.com/abc1234`)
- `pages/api/links.js` — CRUD API for links, backed by Vercel KV
- `pages/api/verify.js` — verifies the Turnstile token server-side before revealing the destination and counting the click

## Deploy to Vercel

1. **Push this folder to a GitHub repo** (or use `vercel` CLI directly from this folder).

2. **Import the repo in Vercel** (vercel.com → Add New → Project).

3. **Add a Vercel KV database:**
   - In your Vercel project → Storage tab → Create Database → KV
   - Connect it to this project — Vercel will auto-fill the `KV_*` environment variables for you.

4. **Create a Cloudflare Turnstile widget:**
   - Go to the Cloudflare dashboard → Turnstile → Add site
   - Add your Vercel domain (e.g. `your-project.vercel.app`)
   - Copy the **Site Key** and **Secret Key**

5. **Set environment variables in Vercel** (Project → Settings → Environment Variables):
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = your Turnstile site key
   - `TURNSTILE_SECRET_KEY` = your Turnstile secret key

6. **Redeploy.** Your dashboard will be live at your Vercel URL, and every link you create will work at `your-project.vercel.app/<slug>`.

## Local development

```bash
npm install
cp .env.local.example .env.local
# fill in .env.local with your Turnstile keys
# (KV vars only needed locally if you want to test against a real KV instance —
# easiest is to pull them with `vercel env pull .env.local` after connecting KV in the dashboard)
npm run dev
```

## Notes

- Slugs are 7-character random IDs unless you specify a custom one.
- Pausing a link makes its verification page return a 404 instead of redirecting.
- Click counts only increment after a successful server-side Turnstile verification, not on every page load.
