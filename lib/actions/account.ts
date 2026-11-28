"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/types";

export async function updateName(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) return { error: "Name can't be empty." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You're signed out." };

  const { data: before } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
  if (before?.full_name === fullName) return { success: "Name unchanged." };
  const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id);
  if (error) return { error: error.message };
  await audit(user.id, "account.name_changed", { details: { from: before?.full_name, to: fullName } });
  revalidatePath("/", "layout");
  return { success: "Name updated." };
}

export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords don't match." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  await audit(data.user.id, "account.password_changed");
  return { success: "Password changed." };
}

export async function updateEmail(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("current_password") ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email." };
  if (!password) return { error: "Enter your current password to confirm." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { error: "You're signed out." };
  if (email === user.email.toLowerCase()) return { error: "That's already your email." };

  // Confirm it's really them: check the current password with a throwaway client.
  const check = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error: pwError } = await check.auth.signInWithPassword({ email: user.email, password });
  if (pwError) return { error: "Current password is incorrect." };
  await check.auth.signOut({ scope: "local" }); // end only this check session, not their real one

  // Apply immediately (no confirmation email), and keep the profile in sync.
  const admin = createAdminClient();
  const { data: taken } = await admin.from("profiles").select("id").eq("email", email).neq("id", user.id).maybeSingle();
  if (taken) return { error: "Another account already uses that email." };

  const { error } = await admin.auth.admin.updateUserById(user.id, { email, email_confirm: true });
  if (error) {
    return { error: /already|exists|registered/i.test(error.message) ? "Another account already uses that email." : error.message };
  }
  await admin.from("profiles").update({ email }).eq("id", user.id);
  await audit(user.id, "account.email_changed", { details: { from: user.email, to: email } });

  revalidatePath("/", "layout");
  return { success: `Email changed. Sign in with ${email} from now on.` };
}
