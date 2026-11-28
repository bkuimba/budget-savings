"use client";

import { useSearchParams } from "next/navigation";

export function LoginNotice() {
  if (!useSearchParams().has("deactivated")) return null;
  return (
    <p role="alert" className="mb-4 animate-pop rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
      Your account isn&apos;t active in the app yet (or was deactivated). Ask an admin to check it.
    </p>
  );
}
