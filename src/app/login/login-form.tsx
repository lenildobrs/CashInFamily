"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

import { signInAction, type LoginState } from "./actions";
import { loginSchema } from "@/lib/validation/auth";

const initialState: LoginState = {};

export function LoginForm({ inviteError, nextPath }: { inviteError: boolean; nextPath: "/" | "/household/accept" }) {
  const [state, action, pending] = useActionState(signInAction, initialState);
  const router = useRouter();
  const [clientError, setClientError] = useState("");

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    if (fragment.get("type") !== "invite") return;

    if (fragment.has("error")) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      router.replace("/login?invite=invalid");
      return;
    }

    const supabase = createClient();
    let cancelled = false;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (cancelled) return;
      if (error || !data.session) {
        setClientError("Não foi possível confirmar o convite. Peça um novo convite ao administrador da família.");
        return;
      }

      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      router.replace("/mfa");
    });

    return () => {
      cancelled = true;
    };
  }, [router]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const parsed = loginSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira seus dados de acesso.");
    } else {
      setClientError("");
    }
  }

  return (
    <form action={action} className="mt-8 space-y-5" onSubmit={validate}>
      {inviteError ? <p aria-live="polite" className="text-sm text-destructive">Este convite expirou ou já foi usado. Peça um novo convite ao administrador da família.</p> : null}
      <input name="next" type="hidden" value={nextPath} />
      <label className="block space-y-2 text-sm font-medium">
        E-mail
        <input autoComplete="email" className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" name="email" required type="email" />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Senha
        <input autoComplete="current-password" className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" minLength={12} name="password" required type="password" />
      </label>
      {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive">{clientError || state.error}</p> : null}
      <button className="h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Entrando…" : "Entrar"}
      </button>
      <p className="text-center text-xs leading-5 text-muted-foreground">Acesso restrito aos membros da família. O cadastro público está desativado.</p>
    </form>
  );
}





