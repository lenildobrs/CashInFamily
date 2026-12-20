"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

import { signInAction, type LoginState } from "./actions";
import { loginSchema } from "@/lib/validation/auth";

const initialState: LoginState = {};

export function LoginForm({ inviteError, nextPath }: { inviteError: boolean; nextPath: "/" | "/household/accept" }) {
  const [state, action, pending] = useActionState(signInAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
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
    <form action={action} className="space-y-5" onSubmit={validate}>
      {inviteError ? <p role="alert" className="rounded-xl bg-[#ffebe4] p-3 text-sm text-[#8e321c]">Este convite expirou ou já foi usado. Peça um novo convite ao administrador da família.</p> : null}
      <input name="next" type="hidden" value={nextPath} />
      <label className="block space-y-2 text-sm font-medium">
        E-mail
        <input autoComplete="email" className="mt-2 h-12 w-full rounded-xl border border-[#819d98] bg-white px-3 text-base font-normal" autoCapitalize="none" spellCheck={false} name="email" required type="email" />
      </label>
      <div>
        <label className="block text-sm font-medium" htmlFor="password">Senha</label>
        <div className="relative mt-2">
          <input id="password" autoComplete="current-password" spellCheck={false} autoCapitalize="none"
            className="h-12 w-full rounded-xl border border-[#819d98] bg-white pl-3 pr-14 text-base"
            minLength={12} name="password" required type={showPassword ? "text" : "password"} />
          <button type="button" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center rounded-xl text-[#476460] hover:text-[#006554]"
            onClick={() => setShowPassword((visible) => !visible)}>
            {showPassword ? <EyeOff aria-hidden="true" size={20} /> : <Eye aria-hidden="true" size={20} />}
          </button>
        </div>
      </div>
      {clientError || state.error ? <p role="alert" className="rounded-xl bg-[#ffebe4] p-3 text-sm text-[#8e321c]">{clientError || state.error}</p> : null}
      <button className="min-h-12 w-full cursor-pointer rounded-xl bg-[#b9df61] px-4 text-base font-semibold text-[#173e33] hover:bg-[#c9eb77] disabled:cursor-wait disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Entrando…" : "Entrar"}
      </button>
      <p className="flex items-center justify-center gap-2 text-center text-sm text-[#476460]">
        <LockKeyhole size={16} aria-hidden="true" /> Acesso exclusivo da família.
      </p>
    </form>
  );
}





