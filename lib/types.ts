export type Profile = {
  id: string;
  full_name: string;
  email: string;
  is_admin: boolean;
  active: boolean;
  created_at: string;
};

export type Transaction = {
  id: string;
  kind: "contribution" | "withdrawal";
  amount: number;
  member_id: string | null;
  note: string | null;
  occurred_on: string;
  created_by: string | null;
  created_at: string;
};

export type ActionState = { error?: string; success?: string } | undefined;

export type AuditEntry = {
  id: number;
  actor_id: string | null;
  action: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
};
