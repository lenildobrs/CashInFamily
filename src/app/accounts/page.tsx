import Link from "next/link";
import { ArrowLeft, Landmark } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AccountManager } from "./account-manager";
import { createClient } from "@/lib/supabase/server";

export default function AccountsPage() {
  return <Suspense fallback={<main className="min-h-screen" />}><AccountsContent /></Suspense>;
}

async function AccountsContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const [{ data: members, error: membersError }, { data: accounts, error: accountsError }] = await Promise.all([
    supabase.from("household_members").select("id, display_name").order("created_at"),
    supabase.from("accounts").select("id, owner_member_id, bank_name, type, nickname, current_balance, balance_updated_at, is_active").order("is_active", { ascending: false }).order("nickname"),
  ]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
      <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" href="/"><ArrowLeft size={16} /> Voltar ao painel</Link>
      <div className="mt-6 flex size-12 items-center justify-center rounded-2xl bg-[#e3eadf] text-[#526b55]"><Landmark size={22} /></div>
      <p className="mt-6 text-sm font-medium text-[#71856e]">Inventário financeiro</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Contas</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Cadastre as contas da família e mantenha o saldo atualizado. Não informe senhas bancárias ou dados de cartão.</p>
      {membersError || accountsError ? (
        <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Não foi possível carregar as contas. Confira se as migrações pendentes foram aplicadas ao Supabase.</p>
      ) : !members?.length ? (
        <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Ainda não há membros associados a esta casa.</p>
      ) : (
        <AccountManager accounts={(accounts ?? []) as Parameters<typeof AccountManager>[0]["accounts"]} members={members} />
      )}
    </main>
  );
}
