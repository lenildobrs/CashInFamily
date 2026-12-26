import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Heart } from "lucide-react";
import Link from "next/link";

import { InviteForm } from "./invite-form";
import { createClient } from "@/lib/supabase/server";

export default function HouseholdInvitePage() {
  return <Suspense fallback={<main className="min-h-screen" />}><HouseholdInviteContent /></Suspense>;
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
  if (error) return <InviteMessage message="Não foi possível consultar a casa. Confira se as migrações foram aplicadas ao Supabase." />;
  if (!membership) redirect("/household/setup");
  if (membership.role !== "owner") return <InviteMessage message="Somente o responsável da casa pode gerar o convite." />;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-5 py-12"><span className="mb-6 text-xl font-extrabold tracking-tight">FinHome</span>
      <section className="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-[0_8px_28px_rgba(12,42,10,0.08)] sm:p-9">
        <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" href="/"><ArrowLeft size={16} /> Voltar ao painel</Link>
        <div className="mt-6 flex size-12 items-center justify-center rounded-2xl bg-lime-soft text-ink"><Heart size={22} /></div>
        <p className="mt-6 text-sm font-medium text-muted-foreground">Casa de vocês</p>
        <h1 className="mt-2 font-display text-4xl leading-none">Convide o segundo membro</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Gere um link privado para compartilhar. A outra pessoa precisa ter uma conta e concluir a verificação em duas etapas antes de aceitar.</p>
        <InviteForm />
      </section>
    </main>
  );
}

function InviteMessage({ message }: { message: string }) {
  return <main className="flex min-h-screen items-center justify-center px-5"><p className="max-w-md rounded-2xl border border-border bg-white p-6 text-sm leading-6 text-muted-foreground">{message}</p></main>;
}
