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
      } else if (fragmentCode) {
        window.sessionStorage.removeItem(storageKey);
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

  if (!ready) return <p className="text-sm text-muted-foreground">Verificando o convite…</p>;
  if (!code) return <p className="rounded-xl bg-surface p-4 text-sm leading-6 text-muted-foreground">Link de convite ausente ou inválido. Peça ao responsável da casa para gerar um novo.</p>;

  if (!authenticated) {
    return (
      <div className="space-y-4">
        <p className="rounded-xl bg-surface p-4 text-sm leading-6 text-muted-foreground">O convite foi guardado nesta aba. Entre com sua conta e conclua a verificação em duas etapas para voltar aqui.</p>
        <Link className="flex items-center justify-center min-h-12 w-full cursor-pointer rounded-full bg-primary px-6 text-sm font-extrabold tracking-[0.04em] text-primary-foreground uppercase hover:bg-primary/85 disabled:cursor-wait disabled:opacity-60" href="/login?next=%2Fhousehold%2Faccept">Entrar para continuar</Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5" onSubmit={validate}>
      <input name="code" type="hidden" value={code} />
      <label className="block text-sm font-medium">
        Como devemos chamar você?
        <input autoComplete="name" className="mt-2 h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-3 text-base font-normal placeholder:text-muted-foreground" maxLength={80} name="displayName" placeholder="Seu nome…" required />
      </label>
      {clientError || state.error ? <p role="alert" className="rounded-xl bg-destructive-soft p-3 text-sm text-destructive">{clientError || state.error}</p> : null}
      <button className="min-h-12 w-full cursor-pointer rounded-full bg-primary px-6 text-sm font-extrabold tracking-[0.04em] text-primary-foreground uppercase hover:bg-primary/85 disabled:cursor-wait disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Aceitando convite…" : "Aceitar convite"}
      </button>
      <p className="text-sm leading-5 text-muted-foreground">Esse nome vai identificar seus lançamentos na casa.</p>
    </form>
  );
}
