import { createAdminClient } from "@/lib/supabase/admin";

export type AuditAction =
  | "transaction.added"
  | "transaction.deleted"
  | "member.created"
  | "member.admin_granted"
  | "member.admin_revoked"
  | "member.deactivated"
  | "member.reactivated"
  | "member.password_reset"
  | "account.name_changed"
  | "account.email_changed"
  | "account.password_changed";

/**
 * Record who did what. Names are stored as a snapshot in `details` so the
 * log still reads correctly if someone is renamed later. Never log secrets.
 * A logging failure is reported but doesn't undo the action itself.
 */
export async function audit(
  actorId: string,
  action: AuditAction,
  { targetId = null, details = {} }: { targetId?: string | null; details?: Record<string, unknown> } = {},
) {
  const { error } = await createAdminClient()
    .from("audit_log")
    .insert({ actor_id: actorId, action, target_id: targetId, details });
  if (error) console.error("audit log write failed:", action, error.message);
}
