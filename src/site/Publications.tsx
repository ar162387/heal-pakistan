import { useMemo, useState } from "react";
import { ArrowUpRight, BookOpen, Search } from "lucide-react";
import DOMPurify from "dompurify";
import { publicationFormat, type PublicPublication as Item, type Author } from "@/types/publications";
import { publicLink } from "./data";
import { sanitizeHtml } from "@/lib/utils";

const root = "/publications/";
const labels = { opinion: "Opinion article", reports: "Report", other: "Other publication" };
const date = (item: Item) =>
  new Date(item.published_on).toLocaleDateString("en-GB", { timeZone: "UTC", dateStyle: "long" });
const authorUrl = (profile: Author) => "/authors/" + encodeURIComponent(profile.slug || profile.id);
const authorName = (item: Item) => item.profile?.name || item.author;
function Byline({ item }: { item: Item }) {
  return item.profile ? (
    <a className="site-text-link" href={authorUrl(item.profile)}>
      {item.profile.name}
    </a>
  ) : (
    <>{item.author}</>
  );
}

function AuthorBlock({ item, full = false }: { item: Item; full?: boolean }) {
  const profile = item.profile;
  const Heading = full ? "h1" : "h2";
  return (
    <div className="lib-author">
      {profile && <img src={profile.photo_url} alt="" />}
      <div>
        <div className="lib-label">About the author</div>
        <Heading>{full ? authorName(item) : <Byline item={item} />}</Heading>
        {profile && (
          <>
            <p>{profile.bio}</p>
            {!full && (
              <a className="site-text-link" href={authorUrl(profile)}>
                All publications by {profile.name}
              </a>
            )}
          </>
        )}
      </div>
    </div>
  );
}
function Row({ item }: { item: Item }) {
  return (
    <article className="lib-row">
      <a
        href={root + encodeURIComponent(item.slug || item.id)}
        className="lib-thumb"
        tabIndex={-1}
        aria-hidden="true"
      >
        {item.cover_image_url ? <img src={item.cover_image_url} alt="" loading="lazy" /> : <BookOpen size={50} />}
      </a>
      <div>
        <div className="lib-meta">
          <strong>{labels[publicationFormat(item)]}</strong>
          {item.category && item.category !== "General" && <span>{item.category}</span>}
          <time>{date(item)}</time>
        </div>
        <h2>
          <a href={root + encodeURIComponent(item.slug || item.id)}>{item.title}</a>
        </h2>
        <p>
          By <Byline item={item} />
        </p>
      </div>
      <ArrowUpRight aria-hidden />
    </article>
  );
}
function Reader({ item, items }: { item: Item; items: Item[] }) {
  const score = (a: Item) =>
    Number(a.category === item.category) * 4 +
    Number(publicationFormat(a) === publicationFormat(item)) * 2 +
    Number(authorName(a) === authorName(item));
  const related = items
    .filter((a) => a.id !== item.id)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4);
  const link = publicLink(item.external_url);
  const clean = DOMPurify.sanitize(sanitizeHtml(item.content), {
    ADD_TAGS: ["iframe"],
    ADD_ATTR: ["allowfullscreen"],
    FORBID_ATTR: ["style", "srcdoc"],
  });
  const doc = new DOMParser().parseFromString(clean, "text/html");
  const first = doc.body.firstElementChild;
  if (first?.textContent?.trim() === item.title.trim()) first.remove();
  return (
    <>
      <a href={root} className="lib-back">
        ← All publications
      </a>
      <div className="lib-layout">
        <article>
          <div className="lib-meta">
            <strong>{labels[publicationFormat(item)]}</strong>
            <span>{item.category}</span>
            <time>{date(item)}</time>
          </div>
          <h1>{item.title}</h1>
          <div className="lib-by">
            <p>
              By <Byline item={item} />
            </p>
            {link && (
              <a className="site-button" href={link} rel="noreferrer" target="_blank">
                Open original publication ↗
              </a>
            )}
          </div>
          {item.cover_image_url && <img className="lib-cover" src={item.cover_image_url} alt="" />}
          <div className="lib-body" dangerouslySetInnerHTML={{ __html: doc.body.innerHTML }} />
          <AuthorBlock item={item} />
        </article>
        {!!related.length && (
          <aside className="lib-related">
            <h2>Related publications</h2>
            {related.map((a) => (
              <a className="lib-side" key={a.id} href={root + encodeURIComponent(a.slug || a.id)}>
                {a.cover_image_url && <img src={a.cover_image_url} alt="" />}
                <div>
                  <small>{labels[publicationFormat(a)]}</small>
                  {a.title}
                </div>
              </a>
            ))}
          </aside>
        )}
      </div>
    </>
  );
}

export function Publications({ items, id, author }: { items: Item[]; id?: string; author: boolean }) {
  const params = new URLSearchParams(location.search);
  const format = params.get("format") || "all";
  const [search, setSearch] = useState(params.get("q") || "");
  const [topic, setTopic] = useState("");
  const [writer, setWriter] = useState("");
  const indexed = useMemo(
    () =>
      items.map((item) => {
        const text = new DOMParser().parseFromString(item.content, "text/html").body.textContent;
        return {
          item,
          text: [item.title, authorName(item), item.category, labels[publicationFormat(item)], text]
            .join(" ")
            .toLowerCase(),
        };
      }),
    [items],
  );
  if (id || author) {
    const selected = items.find((a) =>
      author ? a.profile?.slug === id || a.profile?.id === id : a.slug === id || a.id === id,
    );
    if (!selected)
      return (
        <a className="lib-back" href={root}>
          This page is unavailable. Browse all publications →
        </a>
      );
    if (!author) return <Reader item={selected} items={items} />;
    return (
      <>
        <a className="lib-back" href={root}>
          ← All publications
        </a>
        <AuthorBlock item={selected} full />
        <h2 className="lib-section">Published work</h2>
        {items
          .filter((a) => a.profile?.id === selected.profile?.id)
          .map((item) => (
            <Row key={item.id} item={item} />
          ))}
      </>
    );
  }
  const words = search.trim().toLowerCase().split(/\s+/);
  const results = indexed.filter(
    ({ item, text }) =>
      (format === "all" || publicationFormat(item) === format) &&
      (!topic || topic === item.category) &&
      (!writer || writer === authorName(item)) &&
      words.every((word) => text.includes(word)),
  );
  return (
    <>
      <header className="lib-head">
        <h1>Publications</h1>
        <label className="lib-search">
          <Search size={20} />
          <input
            aria-label="Search publications"
            type="search"
            placeholder="Search titles, authors or keywords"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </header>
      <div className="lib-filter">
        <nav>
          {[
            ["all", "All publications"],
            ["opinion", "Opinion articles"],
            ["reports", "Reports"],
            ["other", "Other"],
          ].map(([key, label]) => (
            <a
              key={key}
              aria-current={format === key ? "page" : undefined}
              href={root + (key === "all" ? "" : "?format=" + key)}
            >
              {label}
            </a>
          ))}
        </nav>
        <select aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">All topics</option>
          {[...new Set(items.map((a) => a.category))].sort().map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select aria-label="Author" value={writer} onChange={(e) => setWriter(e.target.value)}>
          <option value="">All authors</option>
          {[...new Set(items.map(authorName))].sort().map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="lib-count" role="status">
        {results.length} {results.length === 1 ? "publication" : "publications"}
        {(topic || writer || search) && (
          <button
            className="site-inline site-text-link"
            onClick={() => {
              setSearch("");
              setTopic("");
              setWriter("");
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      {results.map(({ item }) => (
        <Row key={item.id} item={item} />
      ))}
      {!results.length && (
        <div className="lib-empty">
          <h2>
            {search || topic || writer
              ? "No matching publications"
              : format === "reports"
                ? "No reports have been published yet."
                : "No publications in this section yet."}
          </h2>
          <a className="site-text-link" href={root}>
            Browse all publications
          </a>
        </div>
      )}
    </>
  );
}
