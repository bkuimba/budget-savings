import { createClient } from "@/lib/supabase/server";

/** Returns the signed-in admin's id, or null if the caller isn't an active admin. */
export async function requireAdmin(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("is_admin, active")
    .eq("id", user.id)
    .single();
  return data?.is_admin && data.active ? user.id : null;
}
