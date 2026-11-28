import { Suspense } from "react";
import type { Metadata } from "next";
import { getAuditLog, getCurrentProfile, getProfiles } from "@/lib/data";
import { Card, PageHeader, Skeleton } from "@/components/ui";
import { AuditList } from "@/components/audit-list";

export const metadata: Metadata = { title: "Audit log" };

export default function AuditPage() {
  return (
    <div className="animate-fade-up">
      <PageHeader title="Audit log" subtitle="Who did what, and when. Entries can't be edited or deleted." />
      <Suspense fallback={<Skeleton className="h-[480px] rounded-2xl" />}>
        <Audit />
      </Suspense>
    </div>
  );
}

async function Audit() {
  const [me, profiles, entries] = await Promise.all([getCurrentProfile(), getProfiles(), getAuditLog()]);
  const people = Object.fromEntries(profiles.map((p) => [p.id, p.full_name]));
  return (
    <Card className="overflow-hidden">
      <AuditList entries={entries} people={people} meId={me.id} />
    </Card>
  );
}
