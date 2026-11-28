import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AuditEntry, Profile, Transaction } from "@/lib/types";

/** The signed-in member's profile. Redirects to /login if signed out or deactivated. */
export const getCurrentProfile = cache(async (): Promise<Profile> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  // No profile row or deactivated → the proxy signs them out on this URL.
  if (!data || !data.active) redirect("/login?deactivated=1");
  return data as Profile;
});

export const getProfiles = cache(async (): Promise<Profile[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").order("full_name");
  return (data ?? []) as Profile[];
});

export const getTransactions = cache(async (): Promise<Transaction[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("transactions")
    .select("*")
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });
  return (data ?? []).map((t) => ({ ...t, amount: Number(t.amount) })) as Transaction[];
});

export const getAuditLog = cache(async (limit = 300): Promise<AuditEntry[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as AuditEntry[];
});

export function summarize(transactions: Transaction[], profiles: Profile[]) {
  let contributed = 0;
  let withdrawn = 0;
  const byMember = new Map<string, number>();

  for (const t of transactions) {
    if (t.kind === "contribution") {
      contributed += t.amount;
      if (t.member_id) byMember.set(t.member_id, (byMember.get(t.member_id) ?? 0) + t.amount);
    } else {
      withdrawn += t.amount;
    }
  }

  const members = profiles
    .map((p) => ({ profile: p, total: byMember.get(p.id) ?? 0 }))
    .filter((m) => m.profile.active || m.total > 0)
    .sort((a, b) => b.total - a.total);

  return { contributed, withdrawn, balance: contributed - withdrawn, members };
}
