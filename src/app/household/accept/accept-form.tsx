"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { acceptInviteAction, type AcceptInviteState } from "./actions";
import { acceptHouseholdInviteSchema, householdInviteCodeSchema } from "@/lib/validation/household-invite";

const initialState: AcceptInviteState = {};
const storageKey = "cash-in-family-household-invite";
export function AcceptInviteForm({ authenticated }: { authenticated: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [ready, setReady] = useState(false);
  const [clientError, setClientError] = useState("");
  const [state, action, pending] = useActionState(acceptInviteAction, initialState);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const fragmentCode = window.location.hash.slice(1);
      const candidate = householdInviteCodeSchema.safeParse(fragmentCode);
      if (candidate.success) {
        window.sessionStorage.setItem(storageKey, candidate.data);
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
        setCode(candidate.data);
      } else {
        const storedCode = householdInviteCodeSchema.safeParse(window.sessionStorage.getItem(storageKey));
        if (storedCode.success) setCode(storedCode.data);
      }
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!state.success) return;
    window.sessionStorage.removeItem(storageKey);
    router.replace("/");
    router.refresh();
  }, [router, state.success]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const parsed = acceptHouseholdInviteSchema.safeParse({
      code: formData.get("code"),
      displayName: formData.get("displayName"),
    });
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira os dados informados.");
    } else {
      setClientError("");
    }
  }

  if (!ready) return <p className="mt-8 text-sm text-muted-foreground">Verificando o convite…</p>;
  if (!code) return <p className="mt-8 rounded-xl bg-muted p-4 text-sm leading-6 text-muted-foreground">Link de convite ausente ou inválido. Peça ao responsável da casa para gerar um novo.</p>;

  if (!authenticated) {
    return (
      <div className="mt-8 space-y-4">
        <p className="rounded-xl bg-muted p-4 text-sm leading-6 text-muted-foreground">O convite foi guardado nesta aba. Entre com sua conta existente; depois da verificação em duas etapas você voltará para aceitá-lo.</p>
        <Link className="flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90" href="/login?next=%2Fhousehold%2Faccept">Entrar para continuar</Link>
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 space-y-5" onSubmit={validate}>
      <input name="code" type="hidden" value={code} />
      <label className="block space-y-2 text-sm font-medium">
        Como devemos chamar você?
        <input autoComplete="name" className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" maxLength={80} name="displayName" placeholder="Seu nome" required />
      </label>
      {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive">{clientError || state.error}</p> : null}
      <button className="h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Aceitando convite…" : "Aceitar convite"}
      </button>
      <p className="text-center text-xs leading-5 text-muted-foreground">Ao aceitar, você terá acesso aos dados financeiros compartilhados desta casa.</p>
    </form>
  );
}
