"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/actions/guard";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/types";

export async function createMember(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  if (!me) return { error: "Only admins can add members." };

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const makeAdmin = formData.get("is_admin") === "on";

  if (!fullName) return { error: "Enter their name." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email." };
  if (password.length < 8) return { error: "Temporary password must be at least 8 characters." };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) {
    return { error: /already/i.test(error.message) ? "That email already has an account." : error.message };
  }

  if (makeAdmin && data.user) {
    await admin.from("profiles").update({ is_admin: true }).eq("id", data.user.id);
  }
  await audit(me, "member.created", {
    targetId: data.user?.id,
    details: { target_name: fullName, email, is_admin: makeAdmin },
  });

  revalidatePath("/", "layout");
  return { success: `${fullName}'s account is ready. Share the email and temporary password with them.` };
}

export async function setAdmin(memberId: string, isAdmin: boolean): Promise<ActionState> {
  const me = await requireAdmin();
  if (!me) return { error: "Only admins can change roles." };
  const admin = createAdminClient();
  const { data, error } = await admin.from("profiles").update({ is_admin: isAdmin }).eq("id", memberId).select("full_name").single();
  if (error) return { error: friendly(error.message) };
  await audit(me, isAdmin ? "member.admin_granted" : "member.admin_revoked", {
    targetId: memberId,
    details: { target_name: data.full_name },
  });
  revalidatePath("/", "layout");
  return { success: isAdmin ? "Made admin." : "Admin rights removed." };
}

export async function setActive(memberId: string, active: boolean): Promise<ActionState> {
  const me = await requireAdmin();
  if (!me) return { error: "Only admins can deactivate members." };
  if (me === memberId && !active) return { error: "You can't deactivate your own account." };

  const admin = createAdminClient();
  const { data, error } = await admin.from("profiles").update({ active }).eq("id", memberId).select("full_name").single();
  if (error) return { error: friendly(error.message) };

  // Block (or unblock) sign-in. Their contribution history is kept either way.
  await admin.auth.admin.updateUserById(memberId, { ban_duration: active ? "none" : "876000h" });
  await audit(me, active ? "member.reactivated" : "member.deactivated", {
    targetId: memberId,
    details: { target_name: data.full_name },
  });

  revalidatePath("/", "layout");
  return { success: active ? "Member reactivated." : "Member deactivated." };
}

export async function resetPassword(memberId: string, password: string): Promise<ActionState> {
  const me = await requireAdmin();
  if (!me) return { error: "Only admins can reset passwords." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(memberId, { password });
  if (error) return { error: error.message };
  const { data } = await admin.from("profiles").select("full_name").eq("id", memberId).single();
  await audit(me, "member.password_reset", { targetId: memberId, details: { target_name: data?.full_name } });
  return { success: "Password reset." };
}

function friendly(message: string) {
  return /at least one admin/i.test(message) ? "There must always be at least one admin." : message;
}
