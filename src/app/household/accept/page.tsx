import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "../../auth-shell";

import { AcceptInviteForm } from "./accept-form";
import { createClient } from "@/lib/supabase/server";

export default function HouseholdAcceptPage() {
  return <Suspense fallback={<main role="status" className="min-h-dvh p-6">Carregando…</main>}><HouseholdAcceptContent /></Suspense>;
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
      .eq("user_id", data?.claims?.sub)
      .maybeSingle();
    if (!error && membership) redirect("/");
  }

  return (
    <AuthShell title="Entrar na casa" description="Ao aceitar o convite, você terá acesso às contas e aos lançamentos compartilhados do casal.">
      <AcceptInviteForm authenticated={authenticated} />
    </AuthShell>
  );
}
