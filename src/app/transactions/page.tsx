import { redirect } from "next/navigation";
import { Suspense } from "react";

import { TransactionManager } from "./transaction-manager";
import { AppShell } from "@/components/app-shell";
import { HouseholdChip } from "@/components/household-chip";
import { ContentSkeleton } from "@/components/content-skeleton";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";

export default function TransactionsPage() {
  return <AppShell footer={<Suspense fallback={null}><HouseholdChip /></Suspense>}><Suspense fallback={<ContentSkeleton />}><TransactionsContent /></Suspense></AppShell>;
}

async function TransactionsContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const [{ data: members, error: membersError }, { data: categories, error: categoriesError }, { data: accounts, error: accountsError }, { data: transactions, error: transactionsError }] = await Promise.all([
    supabase.from("household_members").select("id, display_name").order("created_at"),
    supabase.from("categories").select("id, name, kind, color").order("name"),
    supabase.from("accounts").select("id, nickname, bank_name, is_active").order("nickname"),
    supabase.from("transactions").select("id, kind, amount, transaction_date, description, category_id, account_id, responsible_member_id, updated_at").order("transaction_date", { ascending: false }).order("created_at", { ascending: false }).limit(100),
  ]);

  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Fortaleza",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const datePart = (type: string) => dateParts.find((part) => part.type === type)?.value ?? "00";
  const today = `${datePart("year")}-${datePart("month")}-${datePart("day")}`;

  return (
    <div className="space-y-5">
      <PageHeader title="Lançamentos" description="Registre receitas e despesas do casal." />
      {membersError || categoriesError || accountsError || transactionsError ? (
        <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Não foi possível carregar os lançamentos. Confira se as migrações pendentes foram aplicadas ao Supabase.</p>
      ) : !members?.length ? (
        <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Ainda não há membros associados a esta casa.</p>
      ) : (
        <TransactionManager
          accounts={(accounts ?? []) as Parameters<typeof TransactionManager>[0]["accounts"]}
          categories={(categories ?? []) as Parameters<typeof TransactionManager>[0]["categories"]}
          members={members}
          today={today}
          transactions={(transactions ?? []) as Parameters<typeof TransactionManager>[0]["transactions"]}
        />
      )}
    </div>
  );
}
