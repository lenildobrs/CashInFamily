"use client";

import { useActionState, type FormEvent } from "react";
import { LogOut } from "lucide-react";

import { signOutAction, signOutAllAction, type SignOutAllState } from "@/app/login/actions";
import { cn } from "@/lib/utils";

const initialState: SignOutAllState = {};

export function SessionActions({ placement = "down", tone = "light", iconOnly = false }: { placement?: "up" | "down"; tone?: "light" | "dark"; iconOnly?: boolean }) {
  const [state, action, pending] = useActionState(signOutAllAction, initialState);

  function confirmSignOutAll(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Encerrar sua sessão em todos os aparelhos? Você precisará entrar novamente em cada um.")) {
      event.preventDefault();
    }
  }

  return (
    <details className="relative">
      <summary
        className={cn(
          "flex h-12 cursor-pointer list-none items-center gap-3 rounded-full px-5 text-sm font-bold transition-colors [&::-webkit-details-marker]:hidden",
          tone === "dark" ? "text-white/85 hover:bg-white/10" : "border-[1.5px] border-ink text-ink hover:bg-ink/5",
          iconOnly && "size-11 justify-center gap-0 px-0 md:size-12",
        )}
      >
        <LogOut size={18} aria-hidden="true" /> <span className={iconOnly ? "sr-only" : undefined}>Sessão</span>
      </summary>
      <div
        className={cn(
          "absolute z-40 w-64 rounded-2xl bg-white p-2 text-ink shadow-xl ring-1 ring-border",
          placement === "up" ? "bottom-full left-0 mb-2" : "top-full right-0 mt-2",
        )}
      >
        <form action={signOutAction}>
          <button className="h-11 w-full rounded-xl px-3 text-left text-sm font-medium hover:bg-surface" type="submit">Sair deste aparelho</button>
        </form>
        <form action={action} className="mt-1" onSubmit={confirmSignOutAll}>
          <button className="h-11 w-full rounded-xl px-3 text-left text-sm font-medium text-destructive hover:bg-surface disabled:opacity-60" disabled={pending} type="submit">{pending ? "Encerrando…" : "Sair de todos os aparelhos"}</button>
          {state.error ? <p aria-live="polite" className="px-3 py-2 text-xs text-destructive">{state.error}</p> : null}
        </form>
      </div>
    </details>
  );
}
