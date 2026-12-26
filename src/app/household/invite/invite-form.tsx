"use client";

import { useActionState, useEffect, useState } from "react";
import { Copy, Link2, Clock3, ShieldCheck } from "lucide-react";

import { createInviteAction, type CreateInviteState } from "./actions";

const initialState: CreateInviteState = {};

export function InviteForm() {
  const [state, action, pending] = useActionState(createInviteAction, initialState);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const [copyError, setCopyError] = useState(false);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setOrigin(window.location.origin));
    return () => window.cancelAnimationFrame(frame);
  }, []);
  const inviteLink = state.code && origin ? `${origin}/household/accept#${state.code}` : "";

  async function copyLink() {
    if (!inviteLink) return;
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }

  return (
    <div className="space-y-5">
      <ul className="space-y-3 text-sm leading-5 text-muted-foreground">
        <li className="flex gap-3">
          <Clock3 size={20} aria-hidden="true" className="shrink-0 text-ink" />
          O link vale por 48 horas e só pode ser usado uma vez. Gerar outro invalida o anterior.
        </li>
        <li className="flex gap-3">
          <ShieldCheck size={20} aria-hidden="true" className="shrink-0 text-ink" />
          A outra pessoa precisa ter uma conta e concluir a verificação em duas etapas.
        </li>
      </ul>
      {state.error && <p role="alert" className="rounded-xl bg-destructive-soft p-3 text-sm text-destructive">{state.error}</p>}
      {inviteLink && !pending && (
        <div className="space-y-3">
          <label className="block text-sm font-medium">
            Link privado
            <input className="mt-2 h-12 w-full rounded-xl border border-ink bg-surface px-3 text-base"
              readOnly value={inviteLink} onFocus={(event) => event.currentTarget.select()} />
          </label>
          <button className="inline-flex items-center justify-center gap-2 min-h-12 w-full cursor-pointer rounded-full bg-primary px-6 text-sm font-extrabold tracking-[0.04em] text-primary-foreground uppercase hover:bg-primary/85 disabled:cursor-wait disabled:opacity-60" onClick={copyLink} type="button">
            <Copy size={18} aria-hidden="true" /> Copiar link
          </button>
          <p role="status" className="text-sm text-muted-foreground">
            {copied ? "Link copiado. Envie para a pessoa convidada." : copyError ? "Selecione o link acima e copie manualmente." : "Copie o link e envie em uma conversa privada."}
          </p>
        </div>
      )}
      <form action={action} onSubmit={() => { setCopied(false); setCopyError(false); }}>
        <button className={`inline-flex items-center justify-center gap-2 ${state.code
          ? "min-h-11 w-full rounded-xl border border-ink text-sm font-semibold text-ink hover:bg-surface"
          : "min-h-12 w-full cursor-pointer rounded-full bg-primary px-6 text-sm font-extrabold tracking-[0.04em] text-primary-foreground uppercase hover:bg-primary/85 disabled:cursor-wait disabled:opacity-60"}`} disabled={pending} type="submit">
          <Link2 size={18} aria-hidden="true" />
          {pending ? "Gerando convite…" : state.code ? "Substituir convite" : "Gerar link de convite"}
        </button>
      </form>
    </div>
  );
}
