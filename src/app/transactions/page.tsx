import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Ellipsis } from "lucide-react";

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
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-[#e1e7de] text-[#17251d] tabular-nums [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#8bac35] [&_:is(input,select,button,summary,a)]:scroll-mb-32 [&_:is(input,select,button,summary,a)]:touch-manipulation">
      <a href="#conteudo" className="sr-only focus:not-sr-only">Ir aos lançamentos</a>
      <header className="flex items-center justify-between px-5 pb-4 pt-6">
        <Link href="/" aria-label="Voltar ao painel" className="grid size-11 place-items-center rounded-full bg-white text-[#17251d]"><ArrowLeft size={20} /></Link>
        <h1 className="text-lg font-semibold tracking-tight">Novo lançamento</h1>
        <button type="button" aria-label="Mais opções" className="grid size-11 place-items-center rounded-full bg-white text-[#17251d]"><Ellipsis size={21} /></button>
      </header>
      <main id="conteudo" className="px-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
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
