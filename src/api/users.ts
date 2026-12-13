import { supabase } from "@/lib/supabaseClient";
import { AdminUser, AdminRole, AdminStatus } from "@/types/admin";
import { logActivity } from "./activity";

export interface CreateAdminUserInput {
  name: string;
  email: string;
  password: string;
  role: AdminRole;
}

export interface UpdateAdminUserInput {
  role?: AdminRole;
  status?: AdminStatus;
  name?: string;
}

export async function listAdminUsers(): Promise<AdminUser[]> {
  const { data, error } = await supabase.from("admin_users").select("*").order("name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createAdminUser(input: CreateAdminUserInput): Promise<AdminUser> {
  // Created server-side via an Edge Function using the service role key, so the
  // caller's own session is never touched (client-side signUp() would otherwise
  // sign the browser in as the newly created user).
  const { data, error } = await supabase.functions.invoke("create-admin-user", {
    body: input,
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);

  return data.data as AdminUser;
}

export async function updateAdminUser(userId: string, updates: UpdateAdminUserInput): Promise<AdminUser> {
  const { data, error } = await supabase
    .from("admin_users")
    .update(updates)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;

  await logActivity({
    action: "updated_user",
    entity: "admin_users",
    entityId: userId,
    metadata: {...updates},
  });

  return data as AdminUser;
}

export async function deleteAdminUser(userId: string): Promise<void> {
  const { error } = await supabase.from("admin_users").delete().eq("user_id", userId);
  if (error) throw error;

  await logActivity({
    action: "deleted_user",
    entity: "admin_users",
    entityId: userId,
  });
}

