import { Suspense, type ReactNode } from "react";
import { AppNav } from "@/components/app-nav";
import { Avatar, Badge, Skeleton } from "@/components/ui";
import { getCurrentProfile } from "@/lib/data";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <AppNav
        userSlot={
          <Suspense fallback={<Skeleton className="h-12" />}>
            <UserChip />
          </Suspense>
        }
      />
      <main className="pb-28 md:pb-12 md:pl-64">
        <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 md:px-10 md:pt-10">{children}</div>
      </main>
    </div>
  );
}

async function UserChip() {
  const me = await getCurrentProfile();
  return (
    <div className="flex items-center gap-3 rounded-xl px-2 py-1.5">
      <Avatar name={me.full_name} id={me.id} size="sm" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{me.full_name}</p>
        <p className="truncate text-xs text-muted">{me.is_admin ? <Badge tone="brand">Admin</Badge> : "Member"}</p>
      </div>
    </div>
  );
}
