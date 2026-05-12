export type ActivityStatus = "upcoming" | "past";

export interface ActivityGalleryImage {
  id: string;
  activity_id: string;
  image_url: string;
  caption?: string | null;
  sort_order: number;
  created_at: string;
}

export interface Activity {
  id: string;
  slug: string;
  title: string;
  description: string;
  location?: string | null;
  starts_at: string;
  ends_at?: string | null;
  hero_image_url?: string | null;
  is_featured: boolean;
  is_published: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  gallery?: ActivityGalleryImage[];
}

export interface PublicActivity extends Omit<Activity, "created_by" | "is_published" | "updated_at"> {}
