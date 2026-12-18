import { MainNavigation } from "../main-navigation";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AccountManager } from "./account-manager";
import { createClient } from "@/lib/supabase/server";

export default function AccountsPage() {
  return <Suspense fallback={<main role="status" className="min-h-screen p-6">Carregando contas…</main>}><AccountsContent /></Suspense>;
}

async function AccountsContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const [{ data: members, error: membersError }, { data: accounts, count, error: accountsError }] = await Promise.all([
    supabase.from("household_members").select("id, display_name").order("created_at"),
    supabase.from("accounts").select("id, owner_member_id, bank_name, type, nickname, current_balance, balance_updated_at, is_active", { count: "exact" }).order("is_active", { ascending: false }).order("nickname"),
  ]);

  return (
    <div className="min-h-dvh bg-[#f5f8f7] text-[#103835] tabular-nums [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#b65a14] [&_:is(input,select,button,summary,a)]:scroll-mb-32 [&_:is(input,select,button,summary,a)]:touch-manipulation">
      <a href="#contas" className="sr-only focus:not-sr-only">Ir às contas</a>
      <header className="mx-auto max-w-5xl px-4 py-5 sm:px-8">
        <h1 className="text-2xl font-bold tracking-tight">Contas</h1>
      </header>
      <MainNavigation current="/accounts" />
      <main id="contas" className="mx-auto max-w-5xl px-4 pb-[calc(8rem+env(safe-area-inset-bottom))] sm:px-8 md:pb-12">
      {membersError || accountsError || count !== accounts?.length ? (
        <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Não foi possível carregar todas as contas. Atualize a página para tentar novamente.</p>
      ) : !members?.length ? (
        <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Ainda não há membros associados a esta casa.</p>
      ) : (
        <AccountManager accounts={(accounts ?? []) as Parameters<typeof AccountManager>[0]["accounts"]} members={members} />
      )}
      </main>
    </div>
  );
}
