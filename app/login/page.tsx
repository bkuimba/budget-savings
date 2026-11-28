import type { Metadata } from "next";
import { PiggyBank } from "lucide-react";
import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { LoginNotice } from "./notice";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      {/* soft background glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-br from-teal-200/60 via-emerald-100/50 to-sky-100/40 blur-3xl" />

      <div className="relative w-full max-w-sm animate-fade-up">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-ink text-white shadow-lg shadow-slate-900/20">
            <PiggyBank className="size-7" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Family Savings</h1>
          <p className="mt-1.5 text-muted">Sign in to see our shared savings.</p>
        </div>

        <div className="rounded-3xl border border-line bg-white/90 p-6 shadow-xl shadow-slate-900/5 backdrop-blur sm:p-7">
          <Suspense>
            <LoginNotice />
          </Suspense>
          <LoginForm />
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          No account? Ask the family admin to create one for you.
        </p>
      </div>
    </main>
  );
}
