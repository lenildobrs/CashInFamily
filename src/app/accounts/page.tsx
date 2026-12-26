import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AccountManager } from "./account-manager";
import { AppShell } from "@/components/app-shell";
import { HouseholdChip } from "@/components/household-chip";
import { ContentSkeleton } from "@/components/content-skeleton";
import { PageHeader } from "@/components/page-header";
import { AccountWallet, type Movement } from "./wallet";
import { createClient } from "@/lib/supabase/server";

export default function AccountsPage() {
  return <AppShell footer={<Suspense fallback={null}><HouseholdChip /></Suspense>}><Suspense fallback={<ContentSkeleton />}><AccountsContent /></Suspense></AppShell>;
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

  const nowMs = new Date().getTime();

  const { data: movements } = await supabase.from("transactions").select("id, kind, amount, transaction_date, description, account_id").not("account_id", "is", null).order("transaction_date", { ascending: false }).limit(60);

  return (
    <div className="space-y-8">
      <div className="hidden md:block"><PageHeader title="Contas" description="Cadastre as contas da família e mantenha o saldo atualizado. Não informe senhas bancárias ou dados de cartão." /></div>
      {membersError || accountsError ? (
        <p className="mt-8 rounded-2xl bg-surface p-5 text-sm leading-6 text-muted-foreground">Não foi possível carregar as contas. Confira se as migrações pendentes foram aplicadas ao Supabase.</p>
      ) : !members?.length ? (
        <p className="mt-8 rounded-2xl bg-surface p-5 text-sm leading-6 text-muted-foreground">Ainda não há membros associados a esta casa.</p>
      ) : (
        <>
          <div className="md:hidden"><AccountWallet accounts={(accounts ?? []) as Parameters<typeof AccountManager>[0]["accounts"]} members={members} nowMs={nowMs} movements={(movements ?? []) as Movement[]} /></div>
          <div className="hidden md:block"><AccountManager accounts={(accounts ?? []) as Parameters<typeof AccountManager>[0]["accounts"]} members={members} nowMs={nowMs} /></div>
        </>
      )}
    </div>
  );
}
