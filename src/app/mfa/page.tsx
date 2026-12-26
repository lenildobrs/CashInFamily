import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";

import { MfaForm } from "./mfa-form";
import { createClient } from "@/lib/supabase/server";
import { getContinuationPath } from "@/lib/auth/continuation";

export default function MfaPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <Suspense fallback={<main className="min-h-screen" />}><MfaContent searchParams={searchParams} /></Suspense>;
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
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-5 py-12"><span className="mb-6 text-xl font-extrabold tracking-tight">FinHome</span>
      <section className="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-[0_8px_28px_rgba(12,42,10,0.08)] sm:p-9">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-lime-soft text-ink"><ShieldCheck size={22} /></div>
        <p className="mt-6 text-sm font-medium text-muted-foreground">Proteção da conta</p>
        <h1 className="mt-2 font-display text-4xl leading-none">Verificação em duas etapas</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{verifiedFactorId ? "Digite o código atual do seu aplicativo autenticador." : "Antes de continuar, configure seu aplicativo autenticador."}</p>
        <MfaForm verifiedFactorId={verifiedFactorId} nextPath={nextPath} />
      </section>
    </main>
  );
}

