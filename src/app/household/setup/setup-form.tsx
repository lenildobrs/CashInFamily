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
        <input autoComplete="off" className="mt-2 h-12 w-full rounded-xl border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" maxLength={80} name="householdName" placeholder="Família Silva…" required />
      </label>
      <label className="block text-sm font-medium">
        Como devemos chamar você?
        <input autoComplete="name" className="mt-2 h-12 w-full rounded-xl border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" maxLength={80} name="displayName" placeholder="Seu nome…" required />
      </label>
      {clientError || state.error ? <p role="alert" className="rounded-xl bg-[#ffebe4] p-3 text-sm text-[#8e321c]">{clientError || state.error}</p> : null}
      <button className="min-h-12 w-full cursor-pointer rounded-xl bg-[#006554] px-4 font-semibold text-white hover:bg-[#064e46] disabled:cursor-wait disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Criando…" : "Criar casa"}
      </button>
      <p className="text-sm leading-5 text-[#476460]">Já recebeu um convite? Abra o link recebido para entrar na casa existente.</p>
    </form>
  );
}
