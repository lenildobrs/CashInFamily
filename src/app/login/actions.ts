"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getContinuationPath } from "@/lib/auth/continuation";
import { loginSchema } from "@/lib/validation/auth";

export type LoginState = { error?: string };

export async function signInAction(_: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira seus dados de acesso." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.status === 429) return { error: "Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente." };
    return { error: "Não foi possível entrar. Confira seus dados e tente novamente." };
  }

  const nextPath = getContinuationPath(formData.get("next")?.toString());
  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") {
    redirect(nextPath === "/" ? "/mfa" : `/mfa?next=${encodeURIComponent(nextPath)}`);
  }
  redirect(nextPath);
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export type SignOutAllState = { error?: string };

export async function signOutAllAction(previousState: SignOutAllState, formData: FormData): Promise<SignOutAllState> {
  void previousState;
  void formData;
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "global" });
  if (error) return { error: "Não foi possível encerrar as sessões. Verifique sua conexão e tente novamente." };
  redirect("/login");
}
