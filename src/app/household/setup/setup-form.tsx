"use client";

import { useActionState, useState, type FormEvent } from "react";

import { createHouseholdAction, type HouseholdSetupState } from "./actions";
import { householdSchema } from "@/lib/validation/household";

const initialState: HouseholdSetupState = {};

export function SetupForm() {
  const [state, action, pending] = useActionState(createHouseholdAction, initialState);
  const [clientError, setClientError] = useState("");

  function validateForm(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const parsed = householdSchema.safeParse({
      householdName: formData.get("householdName"),
      displayName: formData.get("displayName"),
    });
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira os campos informados.");
    } else {
      setClientError("");
    }
  }

  return (
    <form action={action} className="mt-8 space-y-5" onSubmit={validateForm}>
      <label className="block space-y-2 text-sm font-medium">
        Nome da casa
        <input autoComplete="organization" className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" maxLength={80} name="householdName" placeholder="Ex.: Família Silva" required />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Como devemos chamar você?
        <input autoComplete="name" className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" maxLength={80} name="displayName" placeholder="Seu nome" required />
      </label>
      {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive">{clientError || state.error}</p> : null}
      <button className="h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Criando…" : "Criar casa"}
      </button>
      <p className="text-center text-xs leading-5 text-muted-foreground">A casa será privada e só poderá ser acessada pelos membros convidados.</p>
    </form>
  );
}
