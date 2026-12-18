import { MainNavigation } from "../main-navigation";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { TransactionManager } from "./transaction-manager";
import { createClient } from "@/lib/supabase/server";

export default function TransactionsPage() {
  return <Suspense fallback={<main className="min-h-screen p-6" role="status">Carregando lançamentos…</main>}><TransactionsContent /></Suspense>;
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
    <div className="min-h-dvh bg-[#f5f8f7] text-[#103835] tabular-nums [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#b65a14] [&_:is(input,select,button,summary,a)]:scroll-mb-32 [&_:is(input,select,button,summary,a)]:touch-manipulation">
      <a href="#conteudo" className="sr-only focus:not-sr-only">Ir aos lançamentos</a>
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-5 sm:px-8">
        <h1 className="text-2xl font-bold tracking-tight">Lançamentos</h1>
      </header>
      <MainNavigation />
      <main id="conteudo" className="mx-auto max-w-5xl px-4 pb-[calc(8rem+env(safe-area-inset-bottom))] sm:px-8 md:pb-12">
      {membersError || categoriesError || accountsError || transactionsError ? (
        <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Não foi possível carregar os lançamentos. Atualize a página para tentar novamente.</p>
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
      </main>
    </div>
  );
}
