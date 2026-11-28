"use client";

import { useActionState } from "react";
import { signIn } from "@/lib/actions/auth";
import { Button, Field, FormMessage, Spinner, inputStyles } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, undefined);

  return (
    <form action={action} className="space-y-4">
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required className={inputStyles} placeholder="you@example.com" />
      </Field>
      <Field label="Password">
        <input name="password" type="password" autoComplete="current-password" required className={inputStyles} placeholder="••••••••" />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending} className="w-full py-3">
        {pending && <Spinner />}
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
