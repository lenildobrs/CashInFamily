import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AccountManager } from "./account-manager";
import { AppShell } from "@/components/app-shell";
import { ContentSkeleton } from "@/components/content-skeleton";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";

export default function AccountsPage() {
  return <AppShell><Suspense fallback={<ContentSkeleton />}><AccountsContent /></Suspense></AppShell>;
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
    <div className="space-y-8">
      <PageHeader title="Contas" description="Cadastre as contas da família e mantenha o saldo atualizado. Não informe senhas bancárias ou dados de cartão." />
      {membersError || accountsError ? (
        <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Não foi possível carregar as contas. Confira se as migrações pendentes foram aplicadas ao Supabase.</p>
      ) : !members?.length ? (
        <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Ainda não há membros associados a esta casa.</p>
      ) : (
        <AccountManager accounts={(accounts ?? []) as Parameters<typeof AccountManager>[0]["accounts"]} members={members} />
      )}
    </div>
  );
}
