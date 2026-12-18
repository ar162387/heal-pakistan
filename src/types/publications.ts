export type PublicationType = "article" | "media";
export type PublicationStatus = "draft" | "published";

export type Author = { slug?: string; id: string; name: string; bio: string; photo_url: string };
export type PublicationFormat = "opinion" | "reports" | "other";
export type PublishedLink = { name: string; url: string };
export interface Publication {
  slug?: string;
  author_id?: string | null;
  profile?: Author | null;
  format?: PublicationFormat | null;
  id: string;
  title: string;
  author: string;
  published_on: string; // ISO date string
  type: PublicationType;
  category: string;
  status: PublicationStatus;
  content: string;
  cover_image_url?: string | null;
  published_links: PublishedLink[];
  is_published: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicPublication extends Omit<
  Publication,
  "created_by" | "status" | "is_published" | "updated_at"
> {}

export function publicationFormat(item: Pick<Publication, "format" | "category" | "type">): PublicationFormat {
  return (
    item.format ??
    (/\breports?\b/i.test(item.category) ? "reports" : item.type === "article" ? "opinion" : "other")
  );
}
