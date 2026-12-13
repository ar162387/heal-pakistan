import { supabase } from "@/lib/supabaseClient";
import type { InternshipApplication, InternshipBatch } from "@/types/internships";

export async function listBatches(publishedOnly = true) {
  let query = supabase.from("internship_batches").select("*").order("starts_on", { ascending: false });
  if (publishedOnly) query = query.eq("is_published", true);
  const { data, error } = await query;
  if (error) throw error;
  return data as InternshipBatch[];
}
export async function saveBatch({ id, roster_label, ...values }: InternshipBatch) {
  const table = supabase.from("internship_batches");
  const { data, error } = await (
    id ? table.update(values).eq("id", id) : table.insert({ ...values, roster_label })
  )
    .select()
    .single();
  if (error) throw error;
  return data as InternshipBatch;
}
export async function applyForInternship(batch: InternshipBatch, answers: Record<string, string>) {
  const { error } = await supabase
    .from("internship_applications")
    .insert({ batch_id: batch.id, fields: batch.fields, answers });
  if (error) throw error;
}
export async function listInternshipApplications(batchId: string) {
  const rows: InternshipApplication[] = [];
  const size = 100;
  for (;;) {
    const { data, error } = await supabase
      .from("internship_applications")
      .select("*")
      .eq("batch_id", batchId)
      .order("created_at", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + size - 1);
    if (error) throw error;
    rows.push(...(data as InternshipApplication[]));
    if (data.length < size) return rows;
  }
}
export async function reviewApplication(id: string, status: InternshipApplication["status"]) {
  const { error } = await supabase
    .from("internship_applications")
    .update({ status })
    .eq("id", id)
    .select("id")
    .single();
  if (error) throw error;
}
