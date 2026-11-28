"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LayoutGrid, ListOrdered, Users, UserCircle, PiggyBank, LogOut, ScrollText } from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/components/ui";

const items = [
  { href: "/", label: "Overview", icon: LayoutGrid },
  { href: "/activity", label: "Activity", icon: ListOrdered },
  { href: "/members", label: "Members", icon: Users },
  { href: "/audit", label: "Audit log", icon: ScrollText },
  { href: "/account", label: "Account", icon: UserCircle },
] as const;

export function AppNav({ userSlot }: { userSlot: ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white/80 px-4 py-6 backdrop-blur md:flex">
        <Link href="/" className="mb-8 flex items-center gap-2.5 px-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-ink text-white">
            <PiggyBank className="size-5" />
          </span>
          <span className="font-semibold tracking-tight">Family Savings</span>
        </Link>

        <nav className="flex flex-col gap-1">
          {items.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive(href) ? "bg-ink text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-ink",
              )}
            >
              <Icon className="size-[18px]" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto space-y-2 border-t border-line pt-4">
          {userSlot}
          <form action={signOut}>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink">
              <LogOut className="size-[18px]" />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-canvas/85 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-ink text-white">
            <PiggyBank className="size-4" />
          </span>
          <span className="font-semibold tracking-tight">Family Savings</span>
        </Link>
        <form action={signOut}>
          <button aria-label="Sign out" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-ink">
            <LogOut className="size-5" />
          </button>
        </form>
      </header>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {items.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
              isActive(href) ? "text-ink" : "text-slate-400",
            )}
          >
            <Icon className={cn("size-5 transition-transform", isActive(href) && "scale-110")} />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
