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
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-[#eef1e9] text-[#17251d] tabular-nums [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#8bac35] [&_:is(input,select,button,summary,a)]:scroll-mb-32 [&_:is(input,select,button,summary,a)]:touch-manipulation">
      <a href="#contas" className="sr-only focus:not-sr-only">Ir às contas</a>
      <header className="px-5 py-5">
        <h1 className="text-2xl font-bold tracking-tight">Contas</h1>
      </header>
      <MainNavigation current="/accounts" />
      <main id="contas" className="px-4 pb-[calc(7rem+env(safe-area-inset-bottom))]">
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
