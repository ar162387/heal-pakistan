import { supabase } from "@/lib/supabaseClient";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { logActivity } from "./activity";
import { Activity, ActivityGalleryImage, PublicActivity } from "@/types/activities";

export interface CreateActivityInput {
  title: string;
  description: string;
  location?: string;
  starts_at: string;
  ends_at?: string | null;
  hero_image_url?: string | null;
  is_featured?: boolean;
  is_published?: boolean;
  slug?: string;
}

export type UpdateActivityInput = Partial<CreateActivityInput>;

export interface PublicActivitiesFilters {
  featuredOnly?: boolean;
  limit?: number;
}

const slugify = (value: string) => {
  const base = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  if (base) return base;
  const fallback = Math.random().toString(36).slice(2, 8);
  return `activity-${fallback}`;
};

export async function uploadActivityImage(file: File): Promise<string> {
  return uploadImageToCloudinary(file);
}

export async function listActivities(): Promise<Activity[]> {
  const { data, error } = await supabase
    .from("activities")
    .select("*, gallery:activity_gallery_images(*)")
    .order("starts_at", { ascending: false });

  if (error) throw error;
  return (data as Activity[]) ?? [];
}

export async function createActivity(input: CreateActivityInput, galleryUrls: string[] = []): Promise<Activity> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) throw sessionError;
  const userId = session?.user?.id;
  if (!userId) {
    throw new Error("You must be signed in to create activities.");
  }

  const payload = {
    ...input,
    slug: input.slug ? slugify(input.slug) : slugify(input.title),
    is_featured: input.is_featured ?? false,
    is_published: input.is_published ?? true,
    created_by: userId,
    updated_at: new Date().toISOString(),
  };

  const { data: created, error } = await supabase.from("activities").insert(payload).select().single();
  if (error) throw error;

  if (galleryUrls.length) {
    const galleryPayload = galleryUrls.map((url, index) => ({
      activity_id: created.id as string,
      image_url: url,
      sort_order: index,
    }));

    const { error: galleryError } = await supabase.from("activity_gallery_images").insert(galleryPayload);
    if (galleryError) throw galleryError;
  }

  await logActivity({
    action: "created_activity",
    entity: "activities",
    entityId: created.id,
    metadata: { title: created.title, starts_at: created.starts_at, location: created.location },
  });

  const { data: fullActivity, error: fetchError } = await supabase
    .from("activities")
    .select("*, gallery:activity_gallery_images(*)")
    .eq("id", created.id)
    .single();

  if (fetchError) throw fetchError;
  return fullActivity as Activity;
}

export async function updateActivity(
  id: string,
  updates: UpdateActivityInput,
  newGalleryUrls: string[] = []
): Promise<Activity> {
  const updatePayload = {
    ...updates,
    slug: updates.slug ? slugify(updates.slug) : updates.slug,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase.from("activities").update(updatePayload).eq("id", id).select().single();
  if (error) throw error;

  if (newGalleryUrls.length) {
    const galleryPayload = newGalleryUrls.map((url, index) => ({
      activity_id: id,
      image_url: url,
      sort_order: index,
    }));

    const { error: galleryError } = await supabase.from("activity_gallery_images").insert(galleryPayload);
    if (galleryError) throw galleryError;
  }

  await logActivity({
    action: "updated_activity",
    entity: "activities",
    entityId: id,
    metadata: updates,
  });

  const { data: fullActivity, error: fetchError } = await supabase
    .from("activities")
    .select("*, gallery:activity_gallery_images(*)")
    .eq("id", id)
    .single();

  if (fetchError) throw fetchError;
  return fullActivity as Activity;
}

export async function deleteActivity(id: string): Promise<void> {
  const { error } = await supabase.from("activities").delete().eq("id", id);
  if (error) throw error;

  await logActivity({
    action: "deleted_activity",
    entity: "activities",
    entityId: id,
  });
}

export async function addActivityGalleryImages(activityId: string, imageUrls: string[]): Promise<ActivityGalleryImage[]> {
  if (!imageUrls.length) return [];

  const payload = imageUrls.map((url, index) => ({
    activity_id: activityId,
    image_url: url,
    sort_order: index,
  }));

  const { data, error } = await supabase.from("activity_gallery_images").insert(payload).select();
  if (error) throw error;
  return (data as ActivityGalleryImage[]) ?? [];
}

export async function removeActivityGalleryImage(imageId: string): Promise<void> {
  const { error } = await supabase.from("activity_gallery_images").delete().eq("id", imageId);
  if (error) throw error;
}

export async function fetchPublicActivities(filters: PublicActivitiesFilters = {}): Promise<PublicActivity[]> {
  const { featuredOnly = false, limit } = filters;

  let query = supabase
    .from("activities")
    .select(
      "id, slug, title, description, location, starts_at, ends_at, hero_image_url, is_featured, created_at, gallery:activity_gallery_images(id, image_url, sort_order)"
    )
    .eq("is_published", true)
    .order("starts_at", { ascending: true });

  if (featuredOnly) {
    query = query.eq("is_featured", true);
  }

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data as PublicActivity[]) ?? [];
}

export async function fetchPublicActivity(identifier: string): Promise<PublicActivity | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);

  let query = supabase
    .from("activities")
    .select(
      "id, slug, title, description, location, starts_at, ends_at, hero_image_url, is_featured, created_at, gallery:activity_gallery_images(*)"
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
  return (data as PublicActivity) ?? null;
}
