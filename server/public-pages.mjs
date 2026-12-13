import { createClient } from "@supabase/supabase-js";

const pages = new Map(
  Object.entries({
    "": [
      "HEAL Pakistan · Reach the Unreached",
      "Education, awareness and leadership for communities across Pakistan.",
    ],
    about: ["About us", "Our mission, vision, values and the founders of HEAL Pakistan."],
    alumni: ["Alumni", "Explore HEAL Pakistan internship alumni by batch and university."],
    team: ["Our team", "Meet the founders, cabinet and university chapters of HEAL Pakistan."],
    testimonials: [
      "Testimonials",
      "Read what supporters and interns say about their experiences with HEAL Pakistan.",
    ],
    collaborators: ["Collaborators", "Meet our partners in education, research and community service."],
    internship: ["Internship programme", "Discover current internships, upcoming applications and past batches."],
    publications: ["Publications", "Read opinion articles, research and reports from HEAL Pakistan."],
    activities: ["News & events", "Explore upcoming, ongoing and past HEAL Pakistan activities."],
    gallery: ["Gallery", "Browse photo albums from HEAL Pakistan."],
    contact: ["Contact us", "Contact HEAL Pakistan about volunteering, partnerships and our work."],
  }),
);

const sources = new Map(
  Object.entries({
    publications: [
      "publications",
      "title,content,author,published_on,cover_image_url,profile:publication_authors(name)",
    ],
    authors: ["publication_authors", "name,bio,photo_url"],
    gallery: ["gallery_albums", "title,description,photos"],
    activities: ["activities", "title,description,hero_image_url"],
    chapters: ["chapters", "name,logo_url"],
  }),
);
function published(db, section, fields) {
  const [table] = sources.get(section);
  let query = db.from(table).select(fields);
  if (section !== "authors") query = query.eq("is_published", true);
  if (section === "publications") query = query.eq("status", "published");
  return query.order("slug");
}
const escape = (s) =>
  String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
function excerpt(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 165);
}
async function sitemap(db, origin) {
  const urls = [...pages.keys()].map((key) => (key ? "/" + key + "/" : "/"));
  const lists = await Promise.all(
    [...sources.keys()].map(async (section) => {
      const paths = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await published(db, section, "slug").range(offset, offset + 499);
        if (error) throw error;
        for (const row of data) paths.push("/" + section + "/" + encodeURIComponent(row.slug));
        if (data.length < 500) return paths;
      }
    }),
  );
  return (
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls
      .concat(...lists)
      .map((path) => "<url><loc>" + escape(origin + path) + "</loc></url>")
      .join("") +
    "</urlset>"
  );
}
const redirect = (location) => ({ status: 308, headers: { Location: location }, body: "" });
const missing = {
  status: 404,
  headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" },
  body: '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found · HEAL Pakistan</title><main style="font:1.2rem system-ui;color:#163f2f;margin:12vh auto;max-width:38rem;padding:2rem"><h1>Page not found</h1><p>This link may be outdated or the page may no longer be published.</p><a href="/">HEAL Pakistan home</a> · <a href="/publications/">Publications</a></main></html>',
};

export async function renderPublic(url, env, template) {
  const origin = new URL(env.VITE_SITE_URL || "https://healpak.org").origin;
  const preview = env.VERCEL_ENV !== "production";
  const path = url.pathname.replace(/\/$/, "");
  // Keep bookmarks from the old preview working without exposing a versioned site.
  if (/^\/v[02](\/|$)/.test(path)) {
    const target = path.slice(3).replace(/\/index\.html$/, "").replace(/^\/+/, "");
    return redirect("/" + target + url.search);
  }
  if (path === "/join") {
    url.searchParams.set("join", "");
    return redirect("/" + url.search);
  }
  if (path === "/programs") return redirect("/" + url.search);
  if (/^\/events(\/|$)/.test(path)) return redirect(path.replace(/^\/events/, "/activities") + url.search);
  if (path === "/chapters") return redirect("/team/#chapters");
  if (path === "/authors") return redirect("/publications/");
  if (path === "/index.html" || path === "/site.html") return redirect("/" + url.search);
  const db = () =>
    createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  if (path === "/sitemap.xml")
    return { status: 200, headers: { "Content-Type": "application/xml" }, body: await sitemap(db(), origin) };
  const [, section, raw, extra] = path.split("/");
  const key = section || "";
  if (extra !== undefined || (!raw && !pages.has(key)) || (raw && !sources.has(key))) return missing;
  let [title, description] = pages.get(key) || ["", ""];
  let image = origin + "/logohealpak.jpg";
  let canonical = key ? "/" + key + "/" : "/";
  let article;
  if (raw) {
    let slug;
    try {
      slug = decodeURIComponent(raw);
    } catch {
      return missing;
    }
    if (!slug || slug.includes("/") || slug.length > 300) return missing;
    const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(slug);
    const { data: row, error } = await published(db(), key, "slug," + sources.get(key)[1])
      .eq(uuid ? "id" : "slug", slug)
      .maybeSingle();
    if (error) throw error;
    if (!row) return missing;
    canonical += encodeURIComponent(row.slug);
    if (uuid || url.pathname !== canonical) return redirect(canonical + url.search);
    title = row.title || row.name;
    description = excerpt(row.content || row.description || row.bio) || title + " · HEAL Pakistan";
    const cover = row.cover_image_url || row.hero_image_url || row.photo_url || row.logo_url || row.photos?.[0];
    if (/^https?:\/\//i.test(cover)) image = cover;
    if (key === "publications")
      article = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: title,
        description,
        image,
        datePublished: row.published_on,
        mainEntityOfPage: origin + canonical,
        author: { "@type": "Person", name: row.profile?.name || row.author },
        publisher: { "@type": "Organization", name: "HEAL Pakistan" },
      };
  }
  if (key) title += " · HEAL Pakistan";
  const meta = [
    ["name", "description", description],
    ["property", "og:title", title],
    ["property", "og:description", description],
    ["property", "og:image", image],
    ["property", "og:type", article ? "article" : "website"],
    ["property", "og:url", origin + canonical],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:title", title],
    ["name", "twitter:description", description],
    ["name", "twitter:image", image],
  ];
  const head =
    "<title>" +
    escape(title) +
    '</title><link rel="canonical" href="' +
    escape(origin + canonical) +
    '">' +
    meta.map(([a, k, v]) => "<meta " + a + '="' + k + '" content="' + escape(v) + '">').join("") +
    (preview ? '<meta name="robots" content="noindex">' : "") +
    (article
      ? '<script type="application/ld+json">' + JSON.stringify(article).replaceAll("<", "\\u003c") + "</script>"
      : "");
  return {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
    body: (await template()).replace("</head>", () => head + "</head>"),
  };
}
