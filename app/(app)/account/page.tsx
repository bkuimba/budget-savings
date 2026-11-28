import { Suspense } from "react";
import type { Metadata } from "next";
import { getCurrentProfile } from "@/lib/data";
import { Avatar, Badge, Card, CardHeader, PageHeader, Skeleton } from "@/components/ui";
import { EmailForm, NameForm, PasswordForm } from "./forms";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="animate-fade-up">
      <PageHeader title="Account" subtitle="Your name, email and password." />
      <Suspense fallback={<Skeleton className="h-96 max-w-xl rounded-2xl" />}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const me = await getCurrentProfile();
  return (
    <div className="max-w-xl space-y-6">
      <Card className="flex items-center gap-4 p-5 sm:p-6">
        <Avatar name={me.full_name} id={me.id} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{me.full_name}</p>
          <p className="truncate text-sm text-muted">{me.email}</p>
          <div className="mt-1.5">{me.is_admin ? <Badge tone="brand">Admin</Badge> : <Badge>Member</Badge>}</div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Display name" subtitle="How your name appears to the family." />
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <NameForm defaultName={me.full_name} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Email address" subtitle={`You sign in with ${me.email}.`} />
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <EmailForm currentEmail={me.email} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Change password" subtitle="Replace the temporary password you were given." />
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <PasswordForm />
        </div>
      </Card>
    </div>
  );
}
