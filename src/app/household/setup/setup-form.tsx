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
    <form action={action} className="space-y-5" onSubmit={validateForm}>
      <label className="block text-sm font-medium">
        Nome da casa
        <input autoComplete="off" className="mt-2 h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-3 text-base font-normal placeholder:text-muted-foreground" maxLength={80} name="householdName" placeholder="Família Silva…" required />
      </label>
      <label className="block text-sm font-medium">
        Como devemos chamar você?
        <input autoComplete="name" className="mt-2 h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-3 text-base font-normal placeholder:text-muted-foreground" maxLength={80} name="displayName" placeholder="Seu nome…" required />
      </label>
      {clientError || state.error ? <p role="alert" className="rounded-xl bg-destructive-soft p-3 text-sm text-destructive">{clientError || state.error}</p> : null}
      <button className="min-h-12 w-full cursor-pointer rounded-full bg-primary px-6 text-sm font-extrabold tracking-[0.04em] text-primary-foreground uppercase hover:bg-primary/85 disabled:cursor-wait disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Criando…" : "Criar casa"}
      </button>
      <p className="text-sm leading-5 text-muted-foreground">Já recebeu um convite? Abra o link recebido para entrar na casa existente.</p>
    </form>
  );
}
