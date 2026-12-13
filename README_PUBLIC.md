# HEAL Pakistan public website

Run `npm run dev` and open `/`. The public website has one entry point, `site.html`, which loads `src/site/main.tsx`. The admin application uses `admin.html` and `src/main.tsx` under `/admin`.

## Public routes

- `src/site/main.tsx` loads each public page. `src/site/components/SiteFrame.tsx` renders the shared navigation, footer and application dialogs.
- `server/public-pages.mjs` handles redirects, page metadata, missing pages and the sitemap. Both Vite and the Vercel handler in `api/page.js` use it.
- Public links start at the site root. Use the stored slugs for publications, authors, chapters, events and albums. Old preview bookmarks and ID links redirect to the public site.
- Use `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the public database connection. Canonical URLs default to `https://healpak.org`. If changing the domain, set `VITE_SITE_URL` and update `public/robots.txt`.

## Verification

Run `node --test tests/public-pages.test.mjs`, then `npm run build` and `npm run preview`. Check the homepage, article links, `/sitemap.xml` and `/admin/login`. Preview pages use noindex. The production handler enables indexing when `VERCEL_ENV=production`.
