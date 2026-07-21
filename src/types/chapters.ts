export interface ChapterMember {
  id: string;
  chapter_id: string;
  name: string;
  image_url?: string | null;
  sort_order: number;
  created_at: string;
}

export interface Chapter {
  id: string;
  name: string;
  slug: string;
  logo_url?: string | null;
  background_image_url?: string | null;
  president_name?: string | null;
  president_image_url?: string | null;
  president_role_label: string;
  vice_president_name?: string | null;
  vice_president_image_url?: string | null;
  vice_president_role_label: string;
  general_secretary_name?: string | null;
  general_secretary_image_url?: string | null;
  general_secretary_role_label: string;
  media_head_name?: string | null;
  media_head_image_url?: string | null;
  media_head_role_label: string;
  is_published: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  members?: ChapterMember[];
}

export interface PublicChapter extends Omit<Chapter, "created_by" | "is_published" | "updated_at"> {}
