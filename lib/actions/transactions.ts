"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/actions/guard";
import type { ActionState } from "@/lib/types";

function parseAmount(raw: FormDataEntryValue | null) {
  const n = Number(String(raw ?? "").replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

export async function addTransaction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const adminId = await requireAdmin();
  if (!adminId) return { error: "Only admins can record transactions." };

  const kind = formData.get("kind") === "withdrawal" ? "withdrawal" : "contribution";
  const amount = parseAmount(formData.get("amount"));
  const memberId = String(formData.get("member_id") ?? "") || null;
  const note = String(formData.get("note") ?? "").trim() || null;
  const occurredOn = String(formData.get("occurred_on") ?? "") || undefined;

  if (!amount) return { error: "Enter an amount greater than zero." };
  if (kind === "contribution" && !memberId) return { error: "Choose who made the contribution." };
  if (kind === "withdrawal" && !note) return { error: "Say where the money went." };

  const supabase = await createClient();
  const { error } = await supabase.from("transactions").insert({
    kind,
    amount,
    member_id: kind === "contribution" ? memberId : null,
    note,
    occurred_on: occurredOn,
    created_by: adminId,
  });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { success: kind === "contribution" ? "Contribution recorded." : "Withdrawal recorded." };
}

export async function deleteTransaction(id: string): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: "Only admins can delete transactions." };
  const supabase = await createClient();
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { success: "Transaction deleted." };
}
