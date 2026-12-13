import test from "node:test";
import assert from "node:assert/strict";
import { renderPublic } from "../server/public-pages.mjs";

const env = {
  VITE_SUPABASE_URL: "https://example.supabase.co",
  VITE_SUPABASE_ANON_KEY: "test",
  VERCEL_ENV: "production",
};
const render = (route, settings = env) =>
  renderPublic(new URL(route, "https://example.org"), settings, async () => "<html><head></head></html>");

test("public aliases retain old bookmarks and queries", async () => {
  for (const [path, target] of [
    ["/v2/", "/"],
    ["/v2/about/index.html", "/about"],
    ["/v0/publications/", "/publications"],
    ["/v2/publications/?format=reports", "/publications?format=reports"],
    ["/events/field-day", "/activities/field-day"],
    ["/join", "/?join="],
    ["/programs", "/"],
  ]) {
    const result = await render(path);
    assert.equal(result.status, 308);
    assert.equal(result.headers.Location, target);
  }
  assert.equal((await render("/unknown")).status, 404);
  assert.equal((await render("/about/unexpected")).status, 404);
});

test("only production pages are indexable", async () => {
  assert.match((await render("/testimonials/", { ...env, VERCEL_ENV: "preview" })).body, /noindex/);
  assert.doesNotMatch((await render("/testimonials/")).body, /noindex/);
});

test("a publication ID resolves to a canonical slug and safe article metadata", async (t) => {
  const id = "11111111-2222-3333-4444-555555555555";
  const item = {
    title: "Education & research </script>",
    content: "<p>Our work</p>",
    slug: "education-research",
    published_on: "2026-12-01",
    author: "Author",
  };
  t.mock.method(globalThis, "fetch", async (input) => {
    const url = new URL(input.url || input);
    assert.equal(url.searchParams.get("is_published"), "eq.true");
    assert.equal(url.searchParams.get("status"), "eq.published");
    return Response.json(
      url.searchParams.get("id") === "eq." + id || url.searchParams.get("slug") === "eq." + item.slug
        ? [item]
        : [],
    );
  });
  const result = await render("/publications/" + id + "?src=archive");
  assert.equal(result.status, 308);
  assert.equal(result.headers.Location, "/publications/education-research?src=archive");
  const { body } = await render(result.headers.Location);
  assert.match(body, /rel="canonical" href="https:\/\/healpak.org\/publications\/education-research"/);
  assert.match(body, /Education &amp; research &lt;\/script&gt;/);
  const article = JSON.parse(body.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.equal(article.headline, item.title);
  assert.equal(article.description, "Our work");
  assert.equal((await render("/publications/unavailable")).status, 404);
});
