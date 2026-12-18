import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "../../auth-shell";

import { SetupForm } from "./setup-form";
import { createClient } from "@/lib/supabase/server";

export default function HouseholdSetupPage() {
  return <Suspense fallback={<main role="status" className="min-h-dvh p-6">Carregando…</main>}><HouseholdSetupContent /></Suspense>;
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
    return (
      <AuthShell title="Não foi possível consultar sua casa" description="Confira sua conexão e tente novamente.">
        <form action="/household/setup">
          <button type="submit" className="min-h-12 w-full rounded-xl bg-[#006554] font-semibold text-white hover:bg-[#064e46]">Tentar novamente</button>
        </form>
      </AuthShell>
    );
  }
  if (membership) redirect("/");

  return (
    <AuthShell title="Crie a casa de vocês" description="A casa reúne as contas e os lançamentos do casal. Depois, você poderá convidar a outra pessoa.">
      <SetupForm />
    </AuthShell>
  );
}
