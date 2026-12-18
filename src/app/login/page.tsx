import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "../auth-shell";

import { LoginForm } from "./login-form";
import { InstallApp } from "../install-app";
import { createClient } from "@/lib/supabase/server";
import { getContinuationPath } from "@/lib/auth/continuation";

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; invite?: string; error?: string }> }) {
  return <Suspense fallback={<main className="min-h-dvh p-6" role="status">Carregando…</main>}><LoginContent searchParams={searchParams} /></Suspense>;
}

async function LoginContent({ searchParams }: { searchParams: Promise<{ next?: string; invite?: string; error?: string }> }) {
  const params = await searchParams;
  const nextPath = getContinuationPath(params.next);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (claims) {
    const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance?.currentLevel === "aal2") redirect(nextPath);
    redirect(nextPath === "/" ? "/mfa" : `/mfa?next=${encodeURIComponent(nextPath)}`);
  }

  return (
    <AuthShell
      title="Acesse sua conta"
      description="Entre com o e-mail e a senha da sua conta familiar."
    >
      <LoginForm inviteError={params.invite === "invalid" || params.error === "access_denied"} nextPath={nextPath} />
      {nextPath === "/" && <InstallApp />}
    </AuthShell>
  );
}


