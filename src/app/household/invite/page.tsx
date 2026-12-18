import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "../../auth-shell";
import Link from "next/link";

import { InviteForm } from "./invite-form";
import { createClient } from "@/lib/supabase/server";

export default function HouseholdInvitePage() {
  return <Suspense fallback={<main role="status" className="min-h-dvh p-6">Carregando…</main>}><HouseholdInviteContent /></Suspense>;
}

async function HouseholdInviteContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const { data: membership, error } = await supabase
    .from("household_members")
    .select("role")
    .eq("user_id", data.claims.sub)
    .maybeSingle();
  if (error) return <InviteMessage message="Não foi possível consultar a casa. Atualize a página para tentar novamente." />;
  if (!membership) redirect("/household/setup");
  if (membership.role !== "owner") return <InviteMessage message="Somente o responsável da casa pode gerar o convite." />;

  return (
    <AuthShell title="Convidar para a casa" description="Compartilhe o link apenas com quem vai acompanhar as finanças com você.">
      <InviteForm />
      <BackToDashboard />
    </AuthShell>
  );
}

function BackToDashboard() {
  return (
    <Link className="mt-3 flex min-h-11 items-center justify-center text-sm font-semibold text-[#006554] hover:underline" href="/">
      Voltar ao painel
    </Link>
  );
}

function InviteMessage({ message }: { message: string }) {
  return (
    <AuthShell title="Convite indisponível" description={message}>
      <BackToDashboard />
    </AuthShell>
  );
}
