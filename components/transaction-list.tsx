"use client";

import { useMemo, useState, useTransition } from "react";
import { ArrowDownLeft, ArrowUpRight, Trash2, Receipt } from "lucide-react";
import { deleteTransaction } from "@/lib/actions/transactions";
import { toastResult } from "@/components/toast";
import { EmptyState, Spinner, cn } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import type { Transaction } from "@/lib/types";

type Filter = "all" | "contribution" | "withdrawal";

export function TransactionList({
  transactions,
  names,
  isAdmin,
  meId,
  withFilters = false,
}: {
  transactions: Transaction[];
  names: Record<string, string>;
  isAdmin: boolean;
  meId: string;
  withFilters?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [member, setMember] = useState<string>("");

  const visible = useMemo(
    () =>
      transactions.filter(
        (t) => (filter === "all" || t.kind === filter) && (!member || t.member_id === member),
      ),
    [transactions, filter, member],
  );

  const groups = useMemo(() => {
    if (!withFilters) return [{ label: "", items: visible }];
    const map = new Map<string, Transaction[]>();
    for (const t of visible) {
      const [y, m] = t.occurred_on.split("-").map(Number);
      const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
      map.set(label, [...(map.get(label) ?? []), t]);
    }
    return [...map].map(([label, items]) => ({ label, items }));
  }, [visible, withFilters]);

  const memberOptions = useMemo(
    () => Object.entries(names).sort((a, b) => a[1].localeCompare(b[1])),
    [names],
  );

  return (
    <div>
      {withFilters && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                ["all", "All"],
                ["contribution", "Money in"],
                ["withdrawal", "Money out"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                onClick={() => {
                  setFilter(value);
                  if (value === "withdrawal") setMember("");
                }}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-semibold transition-all",
                  filter === value ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            value={member}
            onChange={(e) => {
              setMember(e.target.value);
              if (e.target.value && filter === "withdrawal") setFilter("all");
            }}
            className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-brand focus:outline-none"
          >
            <option value="">Everyone</option>
            {memberOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={<Receipt className="size-5" />}
          title="Nothing here yet"
          body={
            transactions.length === 0
              ? isAdmin
                ? "Record the first contribution to get started."
                : "Once an admin records contributions, they'll show up here."
              : "No transactions match these filters."
          }
        />
      ) : (
        groups.map((g) => (
          <div key={g.label || "all"}>
            {g.label && (
              <p className="bg-slate-50/70 px-5 py-2 text-xs font-semibold tracking-wide text-muted uppercase sm:px-6">
                {g.label}
              </p>
            )}
            <ul className="divide-y divide-line">
              {g.items.map((t) => (
                <Row key={t.id} t={t} names={names} isAdmin={isAdmin} meId={meId} />
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}

function Row({
  t,
  names,
  isAdmin,
  meId,
}: {
  t: Transaction;
  names: Record<string, string>;
  isAdmin: boolean;
  meId: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const isIn = t.kind === "contribution";
  const who = t.member_id ? (t.member_id === meId ? "You" : names[t.member_id] ?? "Former member") : null;

  const title = isIn ? who : t.note;
  const subtitle = isIn ? t.note || "Contribution" : "Withdrawal";

  return (
    <li className={cn("group flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-slate-50/70 sm:px-6", pending && "opacity-50")}>
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          isIn ? "bg-in-soft text-in" : "bg-out-soft text-out",
        )}
      >
        {isIn ? <ArrowDownLeft className="size-[18px]" /> : <ArrowUpRight className="size-[18px]" />}
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium">{title}</p>
        <p className="truncate text-sm text-muted">
          {subtitle} · {formatDate(t.occurred_on)}
        </p>
      </div>

      <p className={cn("tabular shrink-0 text-[15px] font-semibold", isIn ? "text-in" : "text-ink")}>
        {isIn ? "+" : "−"}
        {formatMoney(t.amount)}
      </p>

      {isAdmin && (
        <div className="flex w-[72px] shrink-0 justify-end">
          {confirming ? (
            <button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  toastResult(await deleteTransaction(t.id));
                  setConfirming(false);
                })
              }
              onBlur={() => !pending && setConfirming(false)}
              autoFocus
              className="flex animate-pop items-center gap-1.5 rounded-lg bg-out px-2.5 py-1.5 text-xs font-semibold text-white"
            >
              {pending ? <Spinner /> : "Delete"}
            </button>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              aria-label="Delete transaction"
              className="rounded-lg p-2 text-slate-300 transition-all hover:bg-out-soft hover:text-out md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      )}
    </li>
  );
}
