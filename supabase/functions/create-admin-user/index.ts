import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ALLOWED_ROLES = ["super_admin", "content_manager", "member"];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  try {
    const authHeader = req.headers.get("Authorization") ?? "";

    // Client scoped to the caller's own JWT, used only to confirm who is calling.
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user: caller },
    } = await callerClient.auth.getUser();

    if (!caller) {
      return jsonResponse({ error: "Not authenticated" }, 401);
    }

    const { data: callerProfile } = await callerClient
      .from("admin_users")
      .select("role")
      .eq("user_id", caller.id)
      .maybeSingle();

    if (callerProfile?.role !== "super_admin") {
      return jsonResponse({ error: "Only super admins can create admin accounts" }, 403);
    }

    const { name, email, password, role } = await req.json();

    if (!name || !email || !password || !role) {
      return jsonResponse({ error: "name, email, password, and role are required" }, 400);
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return jsonResponse({ error: "Invalid role" }, 400);
    }

    // Service-role client: creates the auth user and writes admin_users without
    // touching the caller's session (auth.admin.createUser never signs anyone in).
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    });

    if (createError || !created.user) {
      return jsonResponse({ error: createError?.message ?? "Failed to create user" }, 400);
    }

    const { data: profile, error: profileError } = await adminClient
      .from("admin_users")
      .insert({
        user_id: created.user.id,
        name,
        email,
        role,
        status: "active",
      })
      .select()
      .single();

    if (profileError) {
      // Roll back the auth user so we don't leave an orphaned, un-provisioned account.
      await adminClient.auth.admin.deleteUser(created.user.id);
      return jsonResponse({ error: profileError.message }, 400);
    }

    await adminClient.from("recent_activity").insert({
      actor_id: caller.id,
      action: "created_user",
      entity: "admin_users",
      entity_id: created.user.id,
      metadata: { name, email, role },
    });

    return jsonResponse({ data: profile });
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : "Unexpected error" }, 500);
  }
});
