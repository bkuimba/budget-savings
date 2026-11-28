import { Suspense } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Users } from "lucide-react";
import { getCurrentProfile, getProfiles, getTransactions, summarize } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { Avatar, Badge, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui";
import { TransactionButtons } from "@/components/transaction-dialog";
import { TransactionList } from "@/components/transaction-list";

export default function OverviewPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const [me, profiles, transactions] = await Promise.all([getCurrentProfile(), getProfiles(), getTransactions()]);
  const { balance, contributed, withdrawn, members } = summarize(transactions, profiles);
  const names = Object.fromEntries(profiles.map((p) => [p.id, p.full_name]));
  const mine = members.find((m) => m.profile.id === me.id)?.total ?? 0;
  const top = Math.max(...members.map((m) => m.total), 1);
  const activeMembers = profiles.filter((p) => p.active).map(({ id, full_name }) => ({ id, full_name }));

  return (
    <div className="stagger space-y-6">
      <div>
        <p className="text-sm text-muted">Welcome back,</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{me.full_name.split(" ")[0]}</h1>
      </div>

      {/* Balance hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-teal-900 p-6 text-white shadow-xl shadow-slate-900/15 sm:p-8">
        <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-emerald-300/10 blur-3xl" />

        <div className="relative">
          <p className="text-sm font-medium text-slate-300">Family balance</p>
          <p className="tabular mt-1 text-4xl font-semibold tracking-tight sm:text-5xl">{formatMoney(balance)}</p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
            <div className="rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <ArrowDownLeft className="size-3.5 text-emerald-300" /> Total in
              </p>
              <p className="tabular mt-1 font-semibold">{formatMoney(contributed)}</p>
            </div>
            <div className="rounded-2xl bg-white/[0.07] p-3.5 ring-1 ring-white/10">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <ArrowUpRight className="size-3.5 text-rose-300" /> Total out
              </p>
              <p className="tabular mt-1 font-semibold">{formatMoney(withdrawn)}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-300">
              You&apos;ve contributed <span className="tabular font-semibold text-white">{formatMoney(mine)}</span>
              {contributed > 0 && <> · {Math.round((mine / contributed) * 100)}% of the total</>}
            </p>
            {me.is_admin && <TransactionButtons members={activeMembers} />}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Contributions by member */}
        <Card className="lg:col-span-2">
          <CardHeader title="Who's contributed" subtitle="All-time totals" />
          {members.length === 0 ? (
            <EmptyState icon={<Users className="size-5" />} title="No members yet" body="Add family members from the Members page." />
          ) : (
            <ul className="space-y-4 px-5 pt-1 pb-5 sm:px-6">
              {members.map(({ profile, total }) => (
                <li key={profile.id} className="flex items-center gap-3">
                  <Avatar name={profile.full_name} id={profile.id} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="flex min-w-0 items-center gap-1.5 truncate text-sm font-medium">
                        {profile.full_name}
                        {profile.id === me.id && <Badge tone="muted">You</Badge>}
                      </p>
                      <p className="tabular shrink-0 text-sm font-semibold">{formatMoney(total)}</p>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-[width] duration-700"
                        style={{ width: `${(total / top) * 100}%` }}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Recent activity */}
        <Card className="overflow-hidden lg:col-span-3">
          <CardHeader
            title="Recent activity"
            action={
              <Link
                href="/activity"
                className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-sm font-medium text-brand transition-colors hover:bg-brand-soft"
              >
                View all <ChevronRight className="size-4" />
              </Link>
            }
          />
          <TransactionList transactions={transactions.slice(0, 6)} names={names} isAdmin={me.is_admin} meId={me.id} />
        </Card>
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-40" />
      </div>
      <Skeleton className="h-64 rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-5">
        <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-3" />
      </div>
    </div>
  );
}
