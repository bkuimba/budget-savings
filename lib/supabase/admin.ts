import { createClient } from "@supabase/supabase-js";

/**
 * Supabase client with the secret key. Bypasses Row Level Security, so only
 * use it in server actions AFTER confirming the caller is an admin.
 * Never import this from a Client Component.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
