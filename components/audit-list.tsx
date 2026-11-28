"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  KeyRound,
  Mail,
  Pencil,
  ScrollText,
  Shield,
  ShieldOff,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import { EmptyState, Skeleton, cn } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import type { AuditEntry } from "@/lib/types";

type Category = "all" | "money" | "members" | "accounts";

const meta: Record<string, { icon: typeof ScrollText; tone: string; category: Exclude<Category, "all"> }> = {
  "transaction.added": { icon: ArrowDownLeft, tone: "bg-in-soft text-in", category: "money" },
  "transaction.deleted": { icon: Trash2, tone: "bg-out-soft text-out", category: "money" },
  "member.created": { icon: UserPlus, tone: "bg-brand-soft text-brand", category: "members" },
  "member.admin_granted": { icon: Shield, tone: "bg-brand-soft text-brand", category: "members" },
  "member.admin_revoked": { icon: ShieldOff, tone: "bg-slate-100 text-slate-600", category: "members" },
  "member.deactivated": { icon: UserX, tone: "bg-out-soft text-out", category: "members" },
  "member.reactivated": { icon: UserCheck, tone: "bg-in-soft text-in", category: "members" },
  "member.password_reset": { icon: KeyRound, tone: "bg-amber-50 text-amber-700", category: "members" },
  "account.name_changed": { icon: Pencil, tone: "bg-slate-100 text-slate-600", category: "accounts" },
  "account.email_changed": { icon: Mail, tone: "bg-slate-100 text-slate-600", category: "accounts" },
  "account.password_changed": { icon: KeyRound, tone: "bg-slate-100 text-slate-600", category: "accounts" },
};

// Times are shown in the viewer's own timezone, so render them only in the browser.
const subscribe = () => () => {};
const useIsClient = () => useSyncExternalStore(subscribe, () => true, () => false);

export function AuditList({
  entries,
  people,
  meId,
}: {
  entries: AuditEntry[];
  people: Record<string, string>;
  meId: string;
}) {
  const isClient = useIsClient();
  const [category, setCategory] = useState<Category>("all");
  const [actor, setActor] = useState("");

  const visible = useMemo(
    () =>
      entries.filter(
        (e) => (category === "all" || meta[e.action]?.category === category) && (!actor || e.actor_id === actor),
      ),
    [entries, category, actor],
  );

  const groups = useMemo(() => {
    if (!isClient) return [];
    const map = new Map<string, AuditEntry[]>();
    for (const e of visible) {
      const label = new Date(e.created_at).toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });
      map.set(label, [...(map.get(label) ?? []), e]);
    }
    return [...map];
  }, [visible, isClient]);

  const actors = useMemo(() => {
    const ids = new Set(entries.map((e) => e.actor_id).filter(Boolean) as string[]);
    return [...ids].map((id) => [id, people[id] ?? "Former member"] as const).sort((a, b) => a[1].localeCompare(b[1]));
  }, [entries, people]);

  const name = (id: string | null, fallback?: unknown) =>
    id === meId ? "You" : (id && people[id]) || (typeof fallback === "string" && fallback) || "Someone";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-4 sm:px-6">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {(
            [
              ["all", "All"],
              ["money", "Money"],
              ["members", "Members"],
              ["accounts", "Accounts"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setCategory(value)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition-all",
                category === value ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-brand focus:outline-none"
        >
          <option value="">Anyone</option>
          {actors.map(([id, n]) => (
            <option key={id} value={id}>
              {n}
            </option>
          ))}
        </select>
      </div>

      {!isClient ? (
        <div className="space-y-3 p-6">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="size-5" />}
          title="No activity recorded yet"
          body={entries.length ? "Nothing matches these filters." : "Actions like adding money or managing members will appear here."}
        />
      ) : (
        groups.map(([day, items]) => (
          <div key={day}>
            <p className="bg-slate-50/70 px-5 py-2 text-xs font-semibold tracking-wide text-muted uppercase sm:px-6">{day}</p>
            <ul className="divide-y divide-line">
              {items.map((e) => {
                const m = meta[e.action] ?? { icon: ScrollText, tone: "bg-slate-100 text-slate-600" };
                const Icon =
                  e.action === "transaction.added" && e.details.kind === "withdrawal" ? ArrowUpRight : m.icon;
                const tone =
                  e.action === "transaction.added" && e.details.kind === "withdrawal" ? "bg-out-soft text-out" : m.tone;
                return (
                  <li key={e.id} className="flex items-start gap-3.5 px-5 py-3.5 sm:px-6">
                    <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl", tone)}>
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] leading-snug text-slate-700">
                        <b className="font-semibold text-ink">{name(e.actor_id)}</b> {describe(e, name, meId)}
                      </p>
                      <p className="mt-0.5 text-sm text-muted">
                        {new Date(e.created_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}

function describe(
  e: AuditEntry,
  name: (id: string | null, fallback?: unknown) => string,
  meId: string,
): ReactNode {
  const d = e.details as Record<string, string | number | boolean | null | undefined>;
  const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-ink">{children}</b>;
  const target = <B>{e.target_id === meId ? "you" : name(e.target_id, d.target_name ?? d.member_name)}</B>;
  const their = e.actor_id === meId ? "your" : "their";
  const money = typeof d.amount === "number" ? <B>{formatMoney(d.amount)}</B> : null;
  const when = d.occurred_on ? <> dated {formatDate(String(d.occurred_on))}</> : null;
  const txn =
    d.kind === "withdrawal" ? (
      <>
        a withdrawal of {money} for “{d.note}”{when}
      </>
    ) : (
      <>
        a contribution of {money} from {target}
        {d.note ? <> (“{d.note}”)</> : null}
        {when}
      </>
    );

  switch (e.action) {
    case "transaction.added":
      return <>recorded {txn}</>;
    case "transaction.deleted":
      return <>deleted {txn}</>;
    case "member.created":
      return <>created an account for {target}{d.is_admin ? " as an admin" : ""}</>;
    case "member.admin_granted":
      return <>made {target} an admin</>;
    case "member.admin_revoked":
      return <>removed admin rights from {target}</>;
    case "member.deactivated":
      return <>deactivated {target}</>;
    case "member.reactivated":
      return <>reactivated {target}</>;
    case "member.password_reset":
      return <>reset the password for {target}</>;
    case "account.name_changed":
      return (
        <>
          changed {their} name from <B>{String(d.from)}</B> to <B>{String(d.to)}</B>
        </>
      );
    case "account.email_changed":
      return (
        <>
          changed {their} email from <B>{String(d.from)}</B> to <B>{String(d.to)}</B>
        </>
      );
    case "account.password_changed":
      return <>changed {their} password</>;
    default:
      return <>{e.action}</>;
  }
}
