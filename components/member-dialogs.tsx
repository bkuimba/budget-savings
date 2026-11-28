"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Copy, KeyRound, MoreHorizontal, Shield, ShieldOff, UserPlus, UserX, UserCheck, Wand2 } from "lucide-react";
import { createMember, resetPassword, setActive, setAdmin } from "@/lib/actions/members";
import { Modal } from "@/components/modal";
import { toast, toastResult } from "@/components/toast";
import { Button, Field, FormMessage, Spinner, cn, inputStyles } from "@/components/ui";

function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function PasswordInput({ name = "password" }: { name?: string }) {
  const [value, setValue] = useState("");
  return (
    <div className="flex gap-2">
      <input
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        required
        minLength={8}
        className={cn(inputStyles, "font-mono")}
        placeholder="At least 8 characters"
      />
      <button
        type="button"
        onClick={() => setValue(generatePassword())}
        title="Generate"
        className="shrink-0 rounded-xl border border-line px-3 text-slate-500 transition-colors hover:bg-slate-50 hover:text-ink"
      >
        <Wand2 className="size-4" />
      </button>
      <button
        type="button"
        disabled={!value}
        onClick={() => navigator.clipboard.writeText(value).then(() => toast("Password copied."))}
        title="Copy"
        className="shrink-0 rounded-xl border border-line px-3 text-slate-500 transition-colors hover:bg-slate-50 hover:text-ink disabled:opacity-40"
      >
        <Copy className="size-4" />
      </button>
    </div>
  );
}

export function AddMemberButton() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  return (
    <>
      <Button
        onClick={() => {
          setSession((s) => s + 1);
          setOpen(true);
        }}
      >
        <UserPlus className="size-4" /> Add member
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add a family member"
        description="They'll sign in with this email and temporary password, then can change it under Account."
      >
        <AddMemberForm key={session} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function AddMemberForm({ onDone }: { onDone: () => void }) {
  const [state, action, pending] = useActionState(createMember, undefined);
  useEffect(() => {
    if (state?.success) {
      toast(state.success);
      onDone();
    }
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4">
      <Field label="Full name">
        <input name="full_name" required autoFocus className={inputStyles} placeholder="e.g. Tendai" />
      </Field>
      <Field label="Email">
        <input name="email" type="email" required className={inputStyles} placeholder="name@example.com" />
      </Field>
      <Field label="Temporary password" hint="Use the wand to generate one, then copy it to send to them.">
        <PasswordInput />
      </Field>
      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5 py-3 transition-colors hover:bg-slate-50">
        <input type="checkbox" name="is_admin" className="size-4 accent-teal-700" />
        <span className="text-sm">
          <span className="font-medium">Make admin</span>
          <span className="block text-muted">Admins can record money and manage members.</span>
        </span>
      </label>
      <FormMessage state={state?.error ? state : undefined} />
      <Button type="submit" disabled={pending} className="w-full py-3">
        {pending && <Spinner />}
        Create account
      </Button>
    </form>
  );
}

export function MemberActions({
  id,
  name,
  isAdmin,
  active,
  isMe,
}: {
  id: string;
  name: string;
  isAdmin: boolean;
  active: boolean;
  isMe: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setMenuOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menuOpen]);

  const run = (fn: () => Promise<{ error?: string; success?: string } | undefined>) => {
    setMenuOpen(false);
    start(async () => toastResult(await fn()));
  };

  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-slate-100";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setMenuOpen((o) => !o)}
        disabled={pending}
        aria-label={`Actions for ${name}`}
        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink"
      >
        {pending ? <Spinner /> : <MoreHorizontal className="size-5" />}
      </button>

      {menuOpen && (
        <div className="absolute right-0 z-20 mt-1 w-52 animate-pop rounded-xl border border-line bg-white p-1.5 shadow-xl shadow-slate-900/10">
          {active && (
            <button className={item} onClick={() => run(() => setAdmin(id, !isAdmin))}>
              {isAdmin ? <ShieldOff className="size-4 text-slate-500" /> : <Shield className="size-4 text-slate-500" />}
              {isAdmin ? "Remove admin" : "Make admin"}
            </button>
          )}
          <button
            className={item}
            onClick={() => {
              setMenuOpen(false);
              setResetOpen(true);
            }}
          >
            <KeyRound className="size-4 text-slate-500" /> Reset password
          </button>
          {!isMe && (
            <button
              className={cn(item, active && "text-out hover:bg-out-soft")}
              onClick={() => run(() => setActive(id, !active))}
            >
              {active ? <UserX className="size-4" /> : <UserCheck className="size-4 text-slate-500" />}
              {active ? "Deactivate" : "Reactivate"}
            </button>
          )}
        </div>
      )}

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title={`Reset ${name}'s password`} description="Send them the new password so they can sign in.">
        <form
          className="space-y-4"
          action={(fd) =>
            start(async () => {
              const r = await resetPassword(id, String(fd.get("password") ?? ""));
              toastResult(r);
              if (r?.success) setResetOpen(false);
            })
          }
        >
          <Field label="New password">
            <PasswordInput />
          </Field>
          <Button type="submit" disabled={pending} className="w-full py-3">
            {pending && <Spinner />}
            Set password
          </Button>
        </form>
      </Modal>
    </div>
  );
}

