import { Suspense } from "react";
import type { Metadata } from "next";
import { getCurrentProfile, getProfiles, getTransactions } from "@/lib/data";
import { Card, PageHeader, Skeleton } from "@/components/ui";
import { TransactionButtons } from "@/components/transaction-dialog";
import { TransactionList } from "@/components/transaction-list";

export const metadata: Metadata = { title: "Activity" };

export default function ActivityPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[480px] rounded-2xl" />
        </div>
      }
    >
      <Activity />
    </Suspense>
  );
}

async function Activity() {
  const [me, profiles, transactions] = await Promise.all([getCurrentProfile(), getProfiles(), getTransactions()]);
  const names = Object.fromEntries(profiles.map((p) => [p.id, p.full_name]));
  const activeMembers = profiles.filter((p) => p.active).map(({ id, full_name }) => ({ id, full_name }));

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Activity"
        subtitle="Every contribution and withdrawal, newest first."
        action={me.is_admin ? <TransactionButtons members={activeMembers} variant="light" /> : undefined}
      />
      <Card className="overflow-hidden">
        <TransactionList transactions={transactions} names={names} isAdmin={me.is_admin} meId={me.id} withFilters />
      </Card>
    </div>
  );
}
