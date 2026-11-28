"use client";

import { useActionState, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { addTransaction } from "@/lib/actions/transactions";
import { Modal } from "@/components/modal";
import { toast } from "@/components/toast";
import { Button, Field, FormMessage, Spinner, buttonStyles, cn, inputStyles } from "@/components/ui";

type Kind = "contribution" | "withdrawal";
type Member = { id: string; full_name: string };

const symbol =
  new Intl.NumberFormat("en-US", { style: "currency", currency: process.env.NEXT_PUBLIC_CURRENCY || "USD" })
    .formatToParts(0)
    .find((p) => p.type === "currency")?.value ?? "$";

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function TransactionButtons({ members, variant = "dark" }: { members: Member[]; variant?: "dark" | "light" }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [session, setSession] = useState(0);
  const [date, setDate] = useState("");

  const open = (k: Kind) => {
    setDate(today());
    setSession((s) => s + 1);
    setKind(k);
  };

  const onDark = variant === "dark";
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => open("contribution")}
          className={cn(
            buttonStyles.base,
            "px-4 py-2.5",
            onDark ? "bg-white text-ink hover:bg-slate-100" : "bg-ink text-white hover:bg-slate-800",
          )}
        >
          <ArrowDownLeft className="size-4" /> Add contribution
        </button>
        <button
          onClick={() => open("withdrawal")}
          className={cn(
            buttonStyles.base,
            "px-4 py-2.5",
            onDark
              ? "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15"
              : "border border-line bg-white text-ink hover:bg-slate-50",
          )}
        >
          <ArrowUpRight className="size-4" /> Record withdrawal
        </button>
      </div>

      <Modal
        open={kind !== null}
        onClose={() => setKind(null)}
        title={kind === "withdrawal" ? "Record a withdrawal" : "Add a contribution"}
        description={
          kind === "withdrawal" ? "Money taken out of the savings, and what it was for." : "Money a member put into the savings."
        }
      >
        {kind && (
          <TransactionForm
            key={session}
            kind={kind}
            setKind={setKind}
            members={members}
            defaultDate={date}
            onDone={() => setKind(null)}
          />
        )}
      </Modal>
    </>
  );
}

function TransactionForm({
  kind,
  setKind,
  members,
  defaultDate,
  onDone,
}: {
  kind: Kind;
  setKind: (k: Kind) => void;
  members: Member[];
  defaultDate: string;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState(addTransaction, undefined);

  useEffect(() => {
    if (state?.success) {
      toast(state.success);
      onDone();
    }
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="kind" value={kind} />

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        {(["contribution", "withdrawal"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={cn(
              "rounded-lg py-2 text-sm font-semibold transition-all",
              kind === k ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-ink",
            )}
          >
            {k === "contribution" ? "Money in" : "Money out"}
          </button>
        ))}
      </div>

      <Field label="Amount">
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">{symbol}</span>
          <input
            name="amount"
            inputMode="decimal"
            required
            autoFocus
            placeholder="0.00"
            className={cn(inputStyles, "tabular text-lg font-semibold")}
            style={{ paddingLeft: `${1.25 + symbol.length * 0.55}rem` }}
          />
        </div>
      </Field>

      {kind === "contribution" ? (
        <Field label="Contributed by">
          <select name="member_id" required defaultValue="" className={inputStyles}>
            <option value="" disabled>
              Choose a member…
            </option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
              </option>
            ))}
          </select>
        </Field>
      ) : null}

      <Field label={kind === "withdrawal" ? "Where did it go?" : "Note (optional)"}>
        <input
          name="note"
          required={kind === "withdrawal"}
          placeholder={kind === "withdrawal" ? "e.g. Mum's hospital bill" : "e.g. March contribution"}
          className={inputStyles}
        />
      </Field>

      <Field label="Date">
        <input name="occurred_on" type="date" defaultValue={defaultDate} required className={inputStyles} />
      </Field>

      <FormMessage state={state?.error ? state : undefined} />

      <Button type="submit" disabled={pending} variant={kind === "withdrawal" ? "danger" : "brand"} className="w-full py-3">
        {pending && <Spinner />}
        {kind === "withdrawal" ? "Record withdrawal" : "Save contribution"}
      </Button>
    </form>
  );
}
