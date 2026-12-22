import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoginForm } from "./login-form";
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

  return (
    <main className="grid min-h-dvh md:grid-cols-2">
      <section className="hidden flex-col justify-between bg-lime p-12 text-ink md:flex">
        <span className="text-2xl font-extrabold tracking-tight">FinHome</span>
        <WelcomeArt className="mx-auto w-full max-w-md" />
        <p className="font-display text-6xl leading-none xl:text-7xl">O dinheiro<br />de vocês dois,<br />em um só lugar</p>
      </section>
      <section className="flex items-center justify-center px-5 py-10 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <div className="w-full max-w-md">
          <div className="md:hidden">
            <span className="text-xl font-extrabold tracking-tight">FinHome</span>
            <WelcomeArt className="mx-auto mt-2 w-60" />
            <p className="font-display text-center text-4xl leading-none">O dinheiro de vocês dois,<br />em um só lugar</p>
          </div>
          <h1 className="mt-8 text-3xl font-extrabold tracking-tight md:mt-0">Bem-vindo de volta</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Finanças a Dois, só para vocês.</p>
          <LoginForm inviteError={params.invite === "invalid" || params.error === "access_denied"} nextPath={nextPath} />
        </div>
      </section>
    </main>
  );
}
