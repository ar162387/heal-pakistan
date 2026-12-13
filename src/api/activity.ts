import { supabase } from "@/lib/supabaseClient";
import { RecentActivity } from "@/types/admin";

interface LogActivityInput {
  action: string;
  entity: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

export async function logActivity({ action, entity, entityId, metadata }: LogActivityInput) {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const actorId = session?.user?.id;
  if (!actorId) return;

  const summary = Object.fromEntries(
    Object.entries(metadata || {}).filter(
      ([key, value]) =>
        ["title", "name", "full_name", "status", "is_published", "role", "batch", "type"].includes(key) &&
        ["string", "boolean"].includes(typeof value),
    ),
  );
  const fields = Object.keys(metadata || {}).filter((key) => !/(password|token|email|phone|answers)/i.test(key));
  const { error } = await supabase.from("recent_activity").insert({
    actor_id: actorId,
    action,
    entity,
    entity_id: entityId ?? null,
    metadata: {
      ...summary,
      recorded_fields: fields,
      ...(Array.isArray(metadata?.changed_fields) ? { changed_fields: metadata.changed_fields } : {}),
    },
  });
  if (error) console.warn("Could not save activity", error.code);
}

export async function fetchRecentActivity(limit = 10, offset = 0): Promise<RecentActivity[]> {
  const { data, error } = await supabase
    .from("recent_activity")
    .select(
      "id, actor_id, action, entity, entity_id, metadata, created_at, actor:admin_users!recent_activity_actor_id_fkey(name, role)",
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    actor: Array.isArray(row.actor) ? (row.actor[0] ?? null) : row.actor,
  }));
}

export const pageSize = 25;

export async function activityStaff() {
  const { data, error } = await supabase.from("admin_users").select("user_id,name").order("name");
  if (error) throw error;
  return data as { user_id: string; name: string }[];
}

type Filters = {
  who?: string;
  where?: string;
  what?: string;
  start?: string;
  end?: string;
  record?: string;
  q?: string;
  actors?: string[];
  sections?: string[];
};

export async function activityPage(page: number, f: Filters, signal: AbortSignal) {
  let query = supabase
    .from("recent_activity")
    .select(
      "id,actor_id,action,entity,entity_id,metadata,created_at,actor:admin_users!recent_activity_actor_id_fkey(name,role)",
      { count: "exact" },
    );
  if (f.who) query = query.eq("actor_id", f.who);
  if (f.where) query = query.eq("entity", f.where);
  if (f.what) query = query.eq("action", f.what);
  if (f.record) query = query.eq("entity_id", f.record);
  if (f.start) query = query.gte("created_at", f.start + "T00:00:00+05:00");
  if (f.end) {
    const midnight = Date.parse(f.end + "T00:00:00+05:00");
    query = query.lt("created_at", new Date(midnight + 86400000).toISOString());
  }
  // Keep user text out of PostgREST's logical operators and wildcard syntax.
  const term = f.q
    ?.replace(/[^\p{L}\p{N} -]/gu, " ")
    .trim()
    .replace(/ +/g, "*");
  if (term) {
    const parts = [
      "action",
      "entity",
      "entity_id",
      "metadata->>title",
      "metadata->>name",
      "metadata->>full_name",
      "metadata->>batch",
      "metadata->>status",
      "metadata->>recorded_fields",
      "metadata->>changed_fields",
    ].map((key) => key + ".ilike.*" + term + "*");
    if (f.actors?.length) parts.push("actor_id.in.(" + f.actors.join(",") + ")");
    if (f.sections?.length) parts.push("entity.in.(" + f.sections.join(",") + ")");
    query = query.or(parts.join(","));
  }
  const start = page * pageSize;
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(start, start + pageSize - 1)
    .abortSignal(signal);
  if (error) throw error;
  const rows: RecentActivity[] = data.map((row) => ({
    ...row,
    actor: Array.isArray(row.actor) ? (row.actor[0] ?? null) : row.actor,
  }));
  return { rows, total: count ?? rows.length };
}
