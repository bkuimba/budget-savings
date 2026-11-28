"use client";

import { useActionState, useEffect, useRef } from "react";
import { updateEmail, updateName, updatePassword } from "@/lib/actions/account";
import { Button, Field, FormMessage, Spinner, inputStyles } from "@/components/ui";

export function NameForm({ defaultName }: { defaultName: string }) {
  const [state, action, pending] = useActionState(updateName, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label="Name">
        <input name="full_name" defaultValue={defaultName} required className={inputStyles} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>
        {pending && <Spinner />}
        Save name
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.success) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Field label="New password">
        <input name="password" type="password" autoComplete="new-password" minLength={8} required className={inputStyles} />
      </Field>
      <Field label="Confirm new password">
        <input name="confirm" type="password" autoComplete="new-password" minLength={8} required className={inputStyles} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>
        {pending && <Spinner />}
        Update password
      </Button>
    </form>
  );
}

export function EmailForm({ currentEmail }: { currentEmail: string }) {
  const [state, action, pending] = useActionState(updateEmail, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.success) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Field label="New email">
        <input name="email" type="email" autoComplete="email" required className={inputStyles} placeholder={currentEmail} />
      </Field>
      <Field label="Current password" hint="Needed to confirm it's you.">
        <input name="current_password" type="password" autoComplete="current-password" required className={inputStyles} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>
        {pending && <Spinner />}
        Change email
      </Button>
    </form>
  );
}
