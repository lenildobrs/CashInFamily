import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthShell } from "../auth-shell";

import { MfaForm } from "./mfa-form";
import { createClient } from "@/lib/supabase/server";
import { getContinuationPath } from "@/lib/auth/continuation";

export default function MfaPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <Suspense fallback={<main className="min-h-dvh p-6" role="status">Carregando…</main>}><MfaContent searchParams={searchParams} /></Suspense>;
}

async function MfaContent({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  await connection();
  const nextPath = getContinuationPath(params.next);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect(nextPath === "/" ? "/login" : `/login?next=${encodeURIComponent(nextPath)}`);

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel === "aal2") redirect(nextPath);

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verifiedFactorId = factors?.totp.find((factor) => factor.status === "verified")?.id ?? null;

  return (
    <AuthShell
      title="Verificação em duas etapas"
      description={verifiedFactorId
        ? "Abra o aplicativo autenticador e digite o código atual."
        : "Vincule sua conta a um aplicativo autenticador para concluir o primeiro acesso."}
    >
      <MfaForm verifiedFactorId={verifiedFactorId} nextPath={nextPath} />
    </AuthShell>
  );
}

