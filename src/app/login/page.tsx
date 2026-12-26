import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoginForm } from "./login-form";
import { WelcomeGate } from "./welcome-gate";
import { InstallApp } from "@/app/install-app";
import { WelcomeArt } from "@/components/welcome-art";
import { createClient } from "@/lib/supabase/server";
import { getContinuationPath } from "@/lib/auth/continuation";

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; invite?: string; error?: string }> }) {
  return <Suspense fallback={<main className="min-h-dvh bg-background" />}><LoginContent searchParams={searchParams} /></Suspense>;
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

  const inviteError = params.invite === "invalid" || params.error === "access_denied";

  return (
    <main className="grid min-h-dvh md:grid-cols-2">
      <section className="hidden flex-col justify-between bg-lime px-16 py-14 md:flex">
        <span className="text-[22px] font-extrabold">FinHome</span>
        <WelcomeArt className="fh-rise fh-d2 mx-auto w-full max-w-[520px]" />
        <p className="font-display text-6xl leading-none xl:text-[76px]">
          <span className="fh-line"><span className="fh-d3">O dinheiro</span></span>
          <span className="fh-line"><span className="fh-d4">de vocês dois,</span></span>
          <span className="fh-line"><span className="fh-d5">em um só lugar</span></span>
        </p>
      </section>
      <section className="px-6 pt-[max(1.75rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))] md:flex md:items-center md:justify-center md:px-8 md:py-12">
        <div className="mx-auto w-full max-w-[400px]">
          <WelcomeGate
            startOpen={inviteError || nextPath !== "/"}
            welcome={
              <>
                <span className="text-xl font-extrabold">FinHome</span>
                <WelcomeArt className="fh-rise fh-d2 mt-4 w-full" />
                <h1 className="font-display mt-4 text-center text-[clamp(2.5rem,12.5vw,3.125rem)] leading-none">
                  <span className="fh-line"><span className="fh-d3">O dinheiro</span></span>
                  <span className="fh-line"><span className="fh-d4">de vocês dois,</span></span>
                  <span className="fh-line"><span className="fh-d5">em um só lugar</span></span>
                </h1>
              </>
            }
          >
            <span className="text-xl font-extrabold md:hidden">FinHome</span>
            <div className="fh-rise fh-d3 mt-10 md:mt-0">
              <h2 className="text-[32px] leading-tight font-extrabold tracking-tight">Bem-vindo de volta</h2>
              <p className="mt-2 text-[15px] text-muted-foreground">Finanças a Dois, só para vocês.</p>
            </div>
            <div className="fh-rise fh-d4"><LoginForm inviteError={inviteError} nextPath={nextPath} /></div>
            <div className="fh-rise fh-d5"><InstallApp /></div>
          </WelcomeGate>
        </div>
      </section>
    </main>
  );
}
