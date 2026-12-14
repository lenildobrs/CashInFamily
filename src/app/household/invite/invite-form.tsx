"use client";

import { useActionState, useEffect, useState } from "react";
import { Copy, Link2 } from "lucide-react";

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
    <div className="mt-8 space-y-5">
      <form action={action}>
        <button className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60" disabled={pending} type="submit">
          <Link2 size={17} /> {pending ? "Gerando convite…" : state.code ? "Gerar novo convite" : "Gerar convite"}
        </button>
      </form>
      {state.error ? <p aria-live="polite" className="text-sm text-destructive">{state.error}</p> : null}
      {state.code ? (
        <div className="space-y-3 rounded-2xl border border-border bg-white p-4">
          <p className="text-sm font-medium">Convite válido por 48 horas</p>
          <p className="text-xs leading-5 text-muted-foreground">Envie este link apenas para o segundo membro. Ele poderá ser usado uma vez e perde a validade quando você gerar outro.</p>
          <div className="flex gap-2">
            <input aria-label="Link de convite" className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-muted px-3 text-xs" readOnly value={inviteLink} />
            <button aria-label="Copiar link de convite" className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-white hover:bg-muted" onClick={copyLink} type="button"><Copy size={16} /></button>
          </div>
          {copied ? <p aria-live="polite" className="text-xs text-primary">Link copiado.</p> : null}
          {copyError || (!copied && typeof navigator !== "undefined" && !navigator.clipboard) ? <p className="text-xs text-muted-foreground">Selecione e copie o link acima.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
