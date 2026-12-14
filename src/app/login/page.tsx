import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Heart } from "lucide-react";

import { LoginForm } from "./login-form";
import { createClient } from "@/lib/supabase/server";
import { getContinuationPath } from "@/lib/auth/continuation";

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; invite?: string; error?: string }> }) {
  return <Suspense fallback={<main className="min-h-screen" />}><LoginContent searchParams={searchParams} /></Suspense>;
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
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border/80 bg-white/90 p-7 shadow-sm sm:p-9">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-[#e3eadf] text-[#526b55]"><Heart size={22} /></div>
        <p className="mt-6 text-sm font-medium text-[#71856e]">Finanças a Dois</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Acesse sua conta</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Entre para acompanhar os planos e as finanças da família.</p>
        <LoginForm inviteError={params.invite === "invalid" || params.error === "access_denied"} nextPath={nextPath} />
      </section>
    </main>
  );
}


