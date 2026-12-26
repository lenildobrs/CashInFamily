import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Heart } from "lucide-react";

import { SetupForm } from "./setup-form";
import { createClient } from "@/lib/supabase/server";

export default function HouseholdSetupPage() {
  return <Suspense fallback={<main className="min-h-screen" />}><HouseholdSetupContent /></Suspense>;
}

async function HouseholdSetupContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const { data: membership, error } = await supabase
    .from("household_members")
    .select("id")
    .eq("user_id", data.claims.sub)
    .maybeSingle();
  if (error) {
    return <SetupMessage message="Não foi possível consultar sua casa. Confira se a migração inicial foi aplicada ao Supabase." />;
  }
  if (membership) redirect("/");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-5 py-12"><span className="mb-6 text-xl font-extrabold tracking-tight">FinHome</span>
      <section className="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-[0_8px_28px_rgba(12,42,10,0.08)] sm:p-9">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-lime-soft text-ink"><Heart size={22} /></div>
        <p className="mt-6 text-sm font-medium text-muted-foreground">Primeiro passo</p>
        <h1 className="mt-2 font-display text-4xl leading-none">Crie a casa de vocês</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">A casa reúne as finanças do casal em um espaço privado. Depois você poderá convidar o segundo membro.</p>
        <SetupForm />
      </section>
    </main>
  );
}

function SetupMessage({ message }: { message: string }) {
  return <main className="flex min-h-screen items-center justify-center px-5"><p className="max-w-md rounded-2xl border border-border bg-white p-6 text-sm leading-6 text-muted-foreground">{message}</p></main>;
}
