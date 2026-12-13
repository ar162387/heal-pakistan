import { logActivity } from "./activity";
import { supabase } from "@/lib/supabaseClient";

export type Album = {
  slug?: string;
  id: string;
  title: string;
  description: string;
  photos: string[];
  is_published: boolean;
};
export async function listAlbums(publishedOnly = true) {
  let query = supabase
    .from("gallery_albums")
    .select("id,slug,title,description,photos,is_published")
    .order("created_at", { ascending: false });
  if (publishedOnly) query = query.eq("is_published", true);
  const { data, error } = await query;
  if (error) throw error;
  return data as Album[];
}
export async function saveAlbum({ id, ...album }: Album) {
  const table = supabase.from("gallery_albums");
  const { data, error } = await (id ? table.update(album).eq("id", id) : table.insert(album))
    .select("id")
    .single();
  if (error) throw error;
  await logActivity({
    entity: "gallery_albums",
    action: id ? "updated_album" : "created_album",
    entityId: data.id,
    metadata: album,
  });
}
export async function deleteAlbum(id: string) {
  const { error } = await supabase.from("gallery_albums").delete().eq("id", id).select("id").single();
  if (error) throw error;
  await logActivity({ entity: "gallery_albums", action: "deleted_album", entityId: id, metadata: {} });
}
