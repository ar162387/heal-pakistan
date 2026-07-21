import { supabase } from "@/lib/supabaseClient";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { logActivity } from "./activity";
import { Chapter, ChapterMember, PublicChapter } from "@/types/chapters";

export interface ChapterMemberInput {
  name: string;
  image_url?: string | null;
}

export interface CreateChapterInput {
  name: string;
  slug?: string;
  logo_url?: string | null;
  background_image_url?: string | null;
  president_name?: string | null;
  president_image_url?: string | null;
  president_role_label?: string;
  vice_president_name?: string | null;
  vice_president_image_url?: string | null;
  vice_president_role_label?: string;
  general_secretary_name?: string | null;
  general_secretary_image_url?: string | null;
  general_secretary_role_label?: string;
  media_head_name?: string | null;
  media_head_image_url?: string | null;
  media_head_role_label?: string;
  is_published?: boolean;
}

export type UpdateChapterInput = Partial<CreateChapterInput>;

const slugify = (value: string) => {
  const base = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  if (base) return base;
  const fallback = Math.random().toString(36).slice(2, 8);
  return `chapter-${fallback}`;
};

export async function uploadChapterImage(file: File): Promise<string> {
  return uploadImageToCloudinary(file);
}

export async function listChapters(): Promise<Chapter[]> {
  const { data, error } = await supabase
    .from("chapters")
    .select("*, members:chapter_members(*)")
    .order("name", { ascending: true });

  if (error) throw error;
  return (data as Chapter[]) ?? [];
}

async function fetchFullChapter(id: string): Promise<Chapter> {
  const { data, error } = await supabase
    .from("chapters")
    .select("*, members:chapter_members(*)")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data as Chapter;
}

export async function createChapter(input: CreateChapterInput, members: ChapterMemberInput[] = []): Promise<Chapter> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) throw sessionError;
  const userId = session?.user?.id;
  if (!userId) {
    throw new Error("You must be signed in to create chapters.");
  }

  const payload = {
    ...input,
    slug: input.slug ? slugify(input.slug) : slugify(input.name),
    is_published: input.is_published ?? true,
    created_by: userId,
    updated_at: new Date().toISOString(),
  };

  const { data: created, error } = await supabase.from("chapters").insert(payload).select().single();
  if (error) throw error;

  if (members.length) {
    const memberPayload = members.map((member, index) => ({
      chapter_id: created.id as string,
      name: member.name,
      image_url: member.image_url ?? null,
      sort_order: index,
    }));

    const { error: membersError } = await supabase.from("chapter_members").insert(memberPayload);
    if (membersError) throw membersError;
  }

  await logActivity({
    action: "created_chapter",
    entity: "chapters",
    entityId: created.id,
    metadata: { name: created.name },
  });

  return fetchFullChapter(created.id);
}

export async function updateChapter(id: string, updates: UpdateChapterInput): Promise<Chapter> {
  const updatePayload = {
    ...updates,
    slug: updates.slug ? slugify(updates.slug) : updates.slug,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from("chapters").update(updatePayload).eq("id", id);
  if (error) throw error;

  await logActivity({
    action: "updated_chapter",
    entity: "chapters",
    entityId: id,
    metadata: updates,
  });

  return fetchFullChapter(id);
}

export async function deleteChapter(id: string): Promise<void> {
  const { error } = await supabase.from("chapters").delete().eq("id", id);
  if (error) throw error;

  await logActivity({
    action: "deleted_chapter",
    entity: "chapters",
    entityId: id,
  });
}

export async function addChapterMembers(chapterId: string, members: ChapterMemberInput[]): Promise<ChapterMember[]> {
  if (!members.length) return [];

  const { data: existing, error: existingError } = await supabase
    .from("chapter_members")
    .select("sort_order")
    .eq("chapter_id", chapterId)
    .order("sort_order", { ascending: false })
    .limit(1);

  if (existingError) throw existingError;
  const startIndex = existing?.[0]?.sort_order != null ? existing[0].sort_order + 1 : 0;

  const payload = members.map((member, index) => ({
    chapter_id: chapterId,
    name: member.name,
    image_url: member.image_url ?? null,
    sort_order: startIndex + index,
  }));

  const { data, error } = await supabase.from("chapter_members").insert(payload).select();
  if (error) throw error;
  return (data as ChapterMember[]) ?? [];
}

export async function updateChapterMember(
  memberId: string,
  updates: { name?: string; image_url?: string | null }
): Promise<ChapterMember> {
  const { data, error } = await supabase
    .from("chapter_members")
    .update(updates)
    .eq("id", memberId)
    .select()
    .single();

  if (error) throw error;
  return data as ChapterMember;
}

export async function removeChapterMember(memberId: string): Promise<void> {
  const { error } = await supabase.from("chapter_members").delete().eq("id", memberId);
  if (error) throw error;
}

export async function fetchPublicChapters(): Promise<PublicChapter[]> {
  const { data, error } = await supabase
    .from("chapters")
    .select(
      "id, slug, name, logo_url, background_image_url, president_name, president_image_url, president_role_label, vice_president_name, vice_president_image_url, vice_president_role_label, general_secretary_name, general_secretary_image_url, general_secretary_role_label, media_head_name, media_head_image_url, media_head_role_label, created_at, members:chapter_members(*)"
    )
    .eq("is_published", true)
    .order("name", { ascending: true });

  if (error) throw error;
  return (data as PublicChapter[]) ?? [];
}

export async function fetchPublicChapter(identifier: string): Promise<PublicChapter | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);

  let query = supabase
    .from("chapters")
    .select(
      "id, slug, name, logo_url, background_image_url, president_name, president_image_url, president_role_label, vice_president_name, vice_president_image_url, vice_president_role_label, general_secretary_name, general_secretary_image_url, general_secretary_role_label, media_head_name, media_head_image_url, media_head_role_label, created_at, members:chapter_members(*)"
    )
    .eq("is_published", true);

  if (isUuid) {
    const escapedIdentifier = identifier.replace(/"/g, '""');
    query = query.or(`id.eq.${identifier},slug.eq."${escapedIdentifier}"`);
  } else {
    query = query.eq("slug", identifier);
  }

  const { data, error } = await query.maybeSingle();
  if (error && error.code !== "PGRST116") throw error;
  return (data as PublicChapter) ?? null;
}
