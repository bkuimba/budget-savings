"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/actions/guard";
import { audit } from "@/lib/audit";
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
  const { data: row, error } = await supabase
    .from("transactions")
    .insert({
      kind,
      amount,
      member_id: kind === "contribution" ? memberId : null,
      note,
      occurred_on: occurredOn,
      created_by: adminId,
    })
    .select()
    .single();
  if (error) return { error: error.message };

  await audit(adminId, "transaction.added", {
    targetId: row.member_id,
    details: await snapshot(row),
  });

  revalidatePath("/", "layout");
  return { success: kind === "contribution" ? "Contribution recorded." : "Withdrawal recorded." };
}

export async function deleteTransaction(id: string): Promise<ActionState> {
  const adminId = await requireAdmin();
  if (!adminId) return { error: "Only admins can delete transactions." };
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("transactions").delete().eq("id", id).select();
  if (error) return { error: error.message };
  if (!rows?.length) return { error: "That transaction no longer exists." };

  await audit(adminId, "transaction.deleted", {
    targetId: rows[0].member_id,
    details: await snapshot(rows[0]),
  });
  revalidatePath("/", "layout");
  return { success: "Transaction deleted." };
}

type Row = { kind: string; amount: number | string; member_id: string | null; note: string | null; occurred_on: string };

/** What the transaction looked like, so the log stays readable even after deletion. */
async function snapshot(t: Row) {
  let memberName: string | null = null;
  if (t.member_id) {
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("full_name").eq("id", t.member_id).single();
    memberName = data?.full_name ?? null;
  }
  return {
    kind: t.kind,
    amount: Number(t.amount),
    member_name: memberName,
    note: t.note,
    occurred_on: t.occurred_on,
  };
}
