import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { Link, useSearchParams, useBlocker } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthorField } from "./AuthorField";
import { PublishedLinksField } from "./PublishedLinksField";

import { articleBody } from "@/lib/article";
import { stripHtmlToText } from "@/lib/utils";
import { publicationFormat, type Author, type Publication } from "@/types/publications";
import { pakistanDay } from "@/types/internships";
import {
  type CreatePublicationInput,
  createPublication,
  updatePublication,
  deletePublication,
  uploadPublicationImage,
  listAuthors,
  listPublications,
} from "@/api/publications";
import { toast } from "sonner";
const Writer = lazy(() => import("./Writer").then((m) => ({ default: m.Writer })));
const formats = { opinion: "Opinion article", reports: "Report", other: "Other" };
const options = Object.entries(formats).map(([id, label]) => (
  <option value={id} key={id}>
    {label}
  </option>
));
function PreviewAuthor({ id }: { id?: string | null }) {
  const authors = useQuery({ queryKey: ["authors"], queryFn: listAuthors, enabled: !!id });
  const author = authors.data?.find((a) => a.id === id);
  return author ? (
    <div className="flex gap-4 items-start border-t pt-5">
      <img className="w-20 h-20 object-cover rounded-full" src={author.photo_url} alt="" />
      <div>
        <h2 className="font-bold text-xl">{author.name}</h2>
        <p>{author.bio}</p>
      </div>
    </div>
  ) : null;
}
function Composer({
  item,
  profile,
  close,
  categories,
}: {
  item?: Publication;
  profile?: Author;
  close: () => void;
  categories: string[];
}) {
  const [form, set] = useState<CreatePublicationInput>(() => ({
    title: item?.title || "",
    author: profile?.name || item?.author || "",
    author_id: profile?.id || item?.author_id || null,
    type: item?.type || "article",
    category: item?.category || "General",
    format: item ? publicationFormat(item) : "opinion",
    content: item?.content || "",
    cover_image_url: item?.cover_image_url || null,
    published_links: item?.published_links || [],
    published_on: item?.published_on || pakistanDay(),
  }));
  const [dirty, mark] = useState(false),
    [preview, view] = useState(false),
    [busy, uploading] = useState(false),
    [cover, setCover] = useState(false);
  const client = useQueryClient();
  const saved = useRef(false);
  useBlocker(() => dirty && !saved.current && !confirm("Discard unsaved changes to this publication?"));
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [preview]);
  useEffect(() => {
    if (!dirty) return;
    const unload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", unload);
    return () => window.removeEventListener("beforeunload", unload);
  }, [dirty]);
  function patch(values: Partial<CreatePublicationInput>) {
    mark(true);
    set((old) => ({ ...old, ...values }));
  }
  const save = useMutation({
    mutationFn: async (publish: boolean) => {
      const published_links = form.published_links
        .map((link) => ({ ...link, name: link.name.trim(), url: link.url.trim() }))
        .filter((link) => link.name || link.url);
      if (!form.title.trim() || !form.published_on) throw Error("Enter a title and publication date.");
      if (
        publish &&
        (!form.author.trim() ||
          !(stripHtmlToText(form.content).trim() || published_links.length || form.content.includes("<img")))
      )
        throw Error("Add an author and either article content or an “Also published in” link.");
      for (const { name, url } of published_links) {
        if (!name) throw Error("Add the publication name for " + url + ".");
        if (!/^https?:\/\/[^\s/]+\S*$/i.test(url))
          throw Error("The link for " + name + " must begin with https:// or http://.");
      }
      const values: CreatePublicationInput = {
        ...form,
        published_links,
        title: form.title.trim(),
        author: form.author.trim(),
        category: form.category.trim() || "General",
        status: publish ? "published" : "draft",
        is_published: publish,
      };
      if (!item) return createPublication(values);
      const changes = Object.fromEntries(
        Object.entries(values).filter(([key, value]) => JSON.stringify(item[key]) !== JSON.stringify(value)),
      );
      return Object.keys(changes).length ? updatePublication(item.id, changes) : item;
    },
    onSuccess: (data) => {
      saved.current = true;
      mark(false);
      client.invalidateQueries({ queryKey: ["publications"] });
      toast.success(data.status === "draft" ? "Draft saved" : "Publication saved");
      close();
    },
  });
  const locked = save.isPending || busy || cover;
  return (
    <div className="space-y-5">
      <h1 className="sr-only">Publication editor</h1>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          disabled={locked}
          onClick={() => {
            close();
          }}
        >
          Back to library
        </Button>
        <span className="mr-auto text-sm text-muted-foreground">
          {busy || cover ? "Uploading…" : dirty ? "Unsaved changes" : item?.status || "New publication"}
        </span>
        <Button variant="outline" onClick={() => view(!preview)}>
          {preview ? "Keep editing" : "Preview"}
        </Button>
        <Button
          disabled={locked}
          variant="outline"
          onClick={() => {
            if (
              !item?.is_published ||
              confirm("Remove this publication from the public website and save as a draft?")
            )
              save.mutate(false);
          }}
        >
          {item?.is_published ? "Move to draft" : "Save draft"}
        </Button>
        <Button disabled={locked} onClick={() => save.mutate(true)}>
          {save.isPending ? "Saving…" : item?.is_published ? "Update live article" : "Publish"}
        </Button>
      </div>
      {save.isError && (
        <p role="alert" className="text-destructive">
          {save.error.message || "Unable to save. Please try again."}
        </p>
      )}
      {preview && (
        <article className="paper mx-auto max-w-4xl space-y-5">
          <p className="eyebrow">
            {formats[form.format]} · {form.category} · {form.published_on}
          </p>
          <h1 className="font-bold break-words">{form.title || "Untitled"}</h1>
          <p>By {form.author}</p>
          {form.published_links
            .filter((link) => /^https?:\/\//i.test(link.url.trim()))
            .map((link, i) => (
              <a className="block underline" key={i} href={link.url.trim()} target="_blank" rel="noreferrer">
                Also published in {link.name} ↗
              </a>
            ))}
          {form.cover_image_url && <img className="max-h-96 mx-auto" alt="" src={form.cover_image_url} />}
          <div
            className="article-copy max-w-[46rem] mx-auto"
            dangerouslySetInnerHTML={{ __html: articleBody(form.content, form.title) }}
          />
          <PreviewAuthor id={form.author_id} />
        </article>
      )}
      <div className={preview ? "hidden" : "grid xl:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start"}>
        <div className="space-y-4 min-w-0">
          <textarea
            aria-label="Publication title"
            className="field resize-y !text-3xl !font-bold"
            rows={2}
            placeholder="Publication title"
            value={form.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
          <Suspense fallback={<p>Opening editor…</p>}>
            <Writer initial={form.content} onChange={(content) => patch({ content })} busy={uploading} />
          </Suspense>
        </div>
        <aside className="paper grid gap-4">
          <h2 className="text-xl font-bold">Publication details</h2>
          <AuthorField value={form} onChange={(author, author_id) => patch({ author, author_id })} />
          <label>
            Format
            <select
              className="field"
              value={form.format}
              onChange={(e) => patch({ format: e.target.value as Publication["format"] })}
            >
              {options}
            </select>
          </label>
          <label>
            Type
            <select
              className="field"
              value={form.type}
              onChange={(e) => patch({ type: e.target.value as Publication["type"] })}
            >
              <option value="article">Article</option>
              <option value="media">Media</option>
            </select>
          </label>
          <label>
            Category
            <Input list="categories" value={form.category} onChange={(e) => patch({ category: e.target.value })} />
          </label>
          <datalist id="categories">
            {categories.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </datalist>
          <label>
            Publication date
            <Input
              type="date"
              value={form.published_on}
              onChange={(e) => patch({ published_on: e.target.value })}
            />
          </label>
          <PublishedLinksField
            links={form.published_links}
            onChange={(published_links) => patch({ published_links })}
          />
          <label>
            Cover image
            <Input
              type="file"
              accept="image/*"
              disabled={locked}
              onChange={async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                e.target.value = "";
                setCover(true);
                try {
                  patch({ cover_image_url: await uploadPublicationImage(file) });
                } catch {
                  toast.error("Cover upload failed");
                } finally {
                  setCover(false);
                }
              }}
            />
          </label>
          {form.cover_image_url && (
            <>
              <img alt="Current cover" src={form.cover_image_url} />
              <Button variant="outline" onClick={() => patch({ cover_image_url: null })}>
                Remove cover
              </Button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
export default function PublicationsManagement() {
  const [params, navigate] = useSearchParams();
  const id = params.get("edit"),
    author = params.get("author");
  const [search, filter] = useState(""),
    [status, setStatus] = useState(params.get("status") || ""),
    [format, setFormat] = useState(""),
    [category, setCategory] = useState("");
  const client = useQueryClient();
  const publications = useQuery({ queryKey: ["publications", "library"], queryFn: () => listPublications() });
  const authors = useQuery({ queryKey: ["authors"], queryFn: listAuthors });
  const remove = useMutation({
    mutationFn: deletePublication,
    onSuccess: () => client.invalidateQueries({ queryKey: ["publications"] }),
    onError: () => toast.error("Unable to delete publication."),
  });
  if (publications.isPending || authors.isPending) return <p>Loading library…</p>;
  if (publications.isError || authors.isError)
    return (
      <p role="alert">
        Could not load the library.{" "}
        <button
          onClick={() => {
            publications.refetch();
            authors.refetch();
          }}
        >
          Retry
        </button>
      </p>
    );
  const items = publications.data,
    profiles = new Map(authors.data.map((a) => [a.id, a]));
  const categories = Array.from(new Set(items.map((i) => i.category))).sort();
  const item = items.find((i) => i.id === id);
  if (id && (id === "new" || item))
    return (
      <Composer
        key={id}
        item={item}
        profile={profiles.get(item ? item.author_id : author)}
        categories={categories}
        close={() => {
          const p = new URLSearchParams(params);
          p.delete("edit");
          navigate(p, { replace: true });
        }}
      />
    );
  const by = (x: Publication) => profiles.get(x.author_id)?.name || x.author;
  const results = items.filter(
    (x) =>
      (!author || author === x.author_id) &&
      (!status || status === x.status) &&
      (!category || category === x.category) &&
      (!format || format === publicationFormat(x)) &&
      [x.title, by(x), x.category].join(" ").toLowerCase().includes(search.toLowerCase().trim()),
  );
  return (
    <div className="space-y-5">
      <div className="flex gap-3 flex-wrap items-center">
        <h1 className="mr-auto font-bold">Publications</h1>
        <Button asChild variant="outline">
          <Link to="/admin/authors">Authors</Link>
        </Button>
        <Button onClick={() => navigate({ ...Object.fromEntries(params), edit: "new" })}>New publication</Button>
      </div>
      <div className="paper">
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          <Input
            aria-label="Find publication"
            placeholder="Search title or author"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
          <select className="field" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="draft">Drafts</option>
            <option value="published">Published</option>
          </select>
          <select
            className="field"
            aria-label="Author"
            value={author || ""}
            onChange={(e) => navigate(e.target.value ? { author: e.target.value } : {})}
          >
            <option value="">All authors</option>
            {authors.data.map((a) => (
              <option value={a.id} key={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <select className="field" aria-label="Format" value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="">All formats</option>
            {options}
          </select>
          <select
            className="field"
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <p className="my-4 text-muted-foreground">
          {results.length} of {items.length} publications
        </p>
        {results.map((x) => (
          <article className="flex items-center flex-wrap gap-3 py-4 border-t" key={x.id}>
            {x.cover_image_url && (
              <img alt="" src={x.cover_image_url} className="hidden sm:block h-16 w-20 object-cover rounded" />
            )}
            <div className="flex-1 basis-52">
              <button
                className="text-left text-lg font-bold hover:underline break-words"
                onClick={() => navigate({ edit: x.id })}
              >
                {x.title}
              </button>
              <p className="text-muted-foreground">
                {by(x)} · {formats[publicationFormat(x)]} · {x.published_on}
              </p>
            </div>
            {x.is_published ? (
              <a className="underline" href={"/publications/" + (x.slug || x.id)} target="_blank" rel="noreferrer">
                Published ↗
              </a>
            ) : (
              <span className="bg-amber-50 text-amber-900 px-2 rounded">Draft</span>
            )}
            <Button variant="outline" onClick={() => navigate({ edit: x.id })}>
              Edit
            </Button>
            <Button
              variant="ghost"
              className="text-destructive"
              disabled={remove.isPending}
              onClick={() => {
                if (confirm("Permanently delete “" + x.title + "”?")) remove.mutate(x.id);
              }}
            >
              Delete
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
}
