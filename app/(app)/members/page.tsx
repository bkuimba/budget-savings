import { Suspense } from "react";
import type { Metadata } from "next";
import { getCurrentProfile, getProfiles, getTransactions, summarize } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { Avatar, Badge, Card, PageHeader, Skeleton, cn } from "@/components/ui";
import { AddMemberButton, MemberActions } from "@/components/member-dialogs";

export const metadata: Metadata = { title: "Members" };

export default function MembersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      }
    >
      <Members />
    </Suspense>
  );
}

async function Members() {
  const [me, profiles, transactions] = await Promise.all([getCurrentProfile(), getProfiles(), getTransactions()]);
  const { contributed, members } = summarize(transactions, profiles);
  const totals = new Map(members.map((m) => [m.profile.id, m.total]));

  const sorted = [...profiles].sort(
    (a, b) => Number(b.active) - Number(a.active) || Number(b.is_admin) - Number(a.is_admin) || a.full_name.localeCompare(b.full_name),
  );
  const activeCount = profiles.filter((p) => p.active).length;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Members"
        subtitle={`${activeCount} ${activeCount === 1 ? "person" : "people"} in the family savings.`}
        action={me.is_admin ? <AddMemberButton /> : undefined}
      />

      <Card>
        <ul className="divide-y divide-line">
          {sorted.map((p) => {
            const total = totals.get(p.id) ?? 0;
            return (
              <li key={p.id} className={cn("flex items-center gap-4 px-5 py-4 sm:px-6", !p.active && "opacity-60")}>
                <Avatar name={p.full_name} id={p.id} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 font-medium">
                    <span className="truncate">{p.full_name}</span>
                    {p.id === me.id && <Badge tone="muted">You</Badge>}
                    {p.is_admin && <Badge tone="brand">Admin</Badge>}
                    {!p.active && <Badge tone="out">Deactivated</Badge>}
                  </p>
                  <p className="truncate text-sm text-muted">{p.email}</p>
                </div>
                <div className="text-right">
                  <p className="tabular font-semibold">{formatMoney(total)}</p>
                  <p className="text-xs text-muted">
                    {contributed > 0 ? `${Math.round((total / contributed) * 100)}% of total` : "contributed"}
                  </p>
                </div>
                {me.is_admin && (
                  <MemberActions id={p.id} name={p.full_name} isAdmin={p.is_admin} active={p.active} isMe={p.id === me.id} />
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {me.is_admin && (
        <p className="mt-4 text-sm text-muted">
          Deactivating someone blocks their sign-in but keeps their contribution history.
        </p>
      )}
    </div>
  );
}
