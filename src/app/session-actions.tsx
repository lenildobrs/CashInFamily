"use client";

import { useActionState, type FormEvent } from "react";

import { signOutAction, signOutAllAction, type SignOutAllState } from "@/app/login/actions";

const initialState: SignOutAllState = {};

export function SessionActions() {
  const [state, action, pending] = useActionState(signOutAllAction, initialState);

  function confirmSignOutAll(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Encerrar sua sessão em todos os aparelhos? Você precisará entrar novamente em cada um.")) {
      event.preventDefault();
    }
  }

  return (
    <details className="relative">
      <summary className="cursor-pointer list-none rounded-full border border-border bg-white/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-white">Sessão</summary>
      <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-border bg-white p-3 shadow-lg">
        <form action={signOutAction}>
          <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted" type="submit">Sair deste aparelho</button>
        </form>
        <form action={action} className="mt-1" onSubmit={confirmSignOutAll}>
          <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-destructive hover:bg-muted disabled:opacity-60" disabled={pending} type="submit">{pending ? "Encerrando…" : "Sair de todos os aparelhos"}</button>
          {state.error ? <p aria-live="polite" className="px-3 py-2 text-xs text-destructive">{state.error}</p> : null}
        </form>
      </div>
    </details>
  );
}
