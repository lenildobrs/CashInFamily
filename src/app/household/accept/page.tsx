import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Heart } from "lucide-react";

import { AcceptInviteForm } from "./accept-form";
import { createClient } from "@/lib/supabase/server";

export default function HouseholdAcceptPage() {
  return <Suspense fallback={<main className="min-h-screen" />}><HouseholdAcceptContent /></Suspense>;
}

async function HouseholdAcceptContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const authenticated = Boolean(data?.claims);

  if (authenticated) {
    const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance?.currentLevel !== "aal2") redirect(`/mfa?next=${encodeURIComponent("/household/accept")}`);

    const { data: membership, error } = await supabase
      .from("household_members")
      .select("id")
      .eq("user_id", data?.claims?.sub ?? "")
      .maybeSingle();
    if (!error && membership) redirect("/");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border/80 bg-white/90 p-7 shadow-sm sm:p-9">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-lime-soft text-ink"><Heart size={22} /></div>
        <p className="mt-6 text-sm font-medium text-muted-foreground">Finanças a Dois</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Aceitar convite da casa</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Confirme seu nome para entrar no espaço financeiro compartilhado.</p>
        <AcceptInviteForm authenticated={authenticated} />
      </section>
    </main>
  );
}
