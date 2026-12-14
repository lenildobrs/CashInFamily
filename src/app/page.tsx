import { ArrowDownLeft, ArrowUpRight, Heart, Plus, Wallet, Percent } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";

import { SessionActions } from "@/app/session-actions";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return <Suspense fallback={<main className="min-h-screen" />}><HomeContent /></Suspense>;
}

async function HomeContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const { data: membership, error: membershipError } = await supabase
    .from("household_members")
    .select("id, role, household_id")
    .maybeSingle();
  if (membershipError || !membership) redirect("/household/setup");

  const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const year = dateParts.find((part) => part.type === "year")?.value ?? "2026";
  const month = dateParts.find((part) => part.type === "month")?.value ?? "01";
  const monthStart = `${year}-${month}-01`;
  const nextMonthStart = new Date(Date.UTC(Number(year), Number(month), 1)).toISOString().slice(0, 10);
  const [{ data: monthTransactions, error: transactionsError }, { data: accounts, error: accountsError }] = await Promise.all([
    supabase.from("transactions").select("kind, amount").gte("transaction_date", monthStart).lt("transaction_date", nextMonthStart),
    supabase.from("accounts").select("current_balance").eq("is_active", true),
  ]);
  const transactionTotals = (monthTransactions ?? []).reduce((totals, transaction) => {
    const amountInCents = toCents(transaction.amount);
    if (transaction.kind === "income") totals.income += amountInCents;
    else totals.expenses += amountInCents;
    return totals;
  }, { income: BigInt(0), expenses: BigInt(0) });
  const accountBalance = (accounts ?? []).reduce((sum, account) => sum + toCents(account.current_balance), BigInt(0));
  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Fortaleza" }).format(new Date(`${monthStart}T12:00:00-03:00`));
  const summaries = [
    { label: "Receitas", value: transactionsError ? "—" : formatCents(transactionTotals.income), icon: ArrowDownLeft, tone: "mint", detail: "Neste mês" },
    { label: "Despesas", value: transactionsError ? "—" : formatCents(transactionTotals.expenses), icon: ArrowUpRight, tone: "rose", detail: "Neste mês" },
    { label: "Sobra do mês", value: transactionsError ? "—" : formatCents(transactionTotals.income - transactionTotals.expenses), icon: Wallet, tone: "sage", detail: "Receitas menos despesas" },
    { label: "Renda comprometida", value: transactionsError ? "—" : transactionTotals.income > BigInt(0) ? `${((Number(transactionTotals.expenses * BigInt(10000) / transactionTotals.income) / 100)).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : "0,00%", icon: Percent, tone: "sage", detail: "Despesas ÷ receitas" },
    { label: "Saldo das contas", value: accountsError ? "—" : formatCents(accountBalance), icon: Wallet, tone: "mint", detail: "Contas ativas" },
  ];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-8 sm:px-8 sm:py-12">
      <header className="flex items-center justify-between gap-4">
        <a href="#inicio" className="flex items-center gap-3" aria-label="Finanças a Dois, início">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-[#e3eadf] text-[#526b55]"><Heart size={21} strokeWidth={2.2} /></span>
          <span><span className="block text-sm font-semibold tracking-tight">Finanças a Dois</span><span className="block text-xs text-muted-foreground">Planejando juntos</span></span>
        </a>
        <div className="flex items-center gap-2">
          <Link className="rounded-full border border-border bg-white/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-white" href="/transactions">Lançamentos</Link>
          <Link className="rounded-full border border-border bg-white/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-white" href="/accounts">Contas</Link>
          <Link className="rounded-full border border-border bg-white/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-white" href="/categories">Categorias</Link>
          {membership.role === "owner" ? <Link className="rounded-full border border-border bg-white/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-white" href="/household/invite">Convidar membro</Link> : null}
          <SessionActions />
        </div>
      </header>

      <section id="inicio" className="mt-14 flex flex-col justify-between gap-6 sm:mt-20 sm:flex-row sm:items-end">
        <div><p className="text-sm font-medium text-[#71856e]">Seu espaço compartilhado</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Olá, vocês dois <span aria-hidden="true">🌿</span></h1><p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">Um lugar tranquilo para acompanhar as finanças e construir planos em conjunto.</p></div>
        <Link href="/transactions" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#526b55] px-4 text-sm font-medium text-white shadow-sm transition hover:bg-[#425945] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#526b55]"><Plus size={17} /> Adicionar lançamento</Link>
      </section>

      <section aria-label="Resumo financeiro" className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {summaries.map(({ label, value, icon: Icon, tone, detail }) => (
          <article key={label} className="rounded-2xl border border-border/80 bg-white/80 p-5 shadow-[0_3px_16px_rgba(51,65,48,0.035)]">
            <div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{label}</p><span className={`flex size-9 items-center justify-center rounded-xl ${tone === "rose" ? "bg-[#f7e9e5] text-[#b87568]" : tone === "mint" ? "bg-[#e4eee5] text-[#58785b]" : "bg-[#ecefe5] text-[#71805d]"}`}><Icon size={18} /></span></div>
            <p className="mt-5 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p>
          </article>
        ))}
      </section>

      {(transactionsError || accountsError) ? <p className="mt-4 rounded-xl border border-border bg-white/80 px-4 py-3 text-sm text-muted-foreground">Não foi possível carregar parte do resumo. Confira se as migrações pendentes foram aplicadas ao Supabase.</p> : null}

      <section className="mt-6 rounded-2xl border border-dashed border-[#cbd5c5] bg-white/55 px-6 py-12 text-center sm:py-16">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#e9eee5] text-[#657b61]"><Wallet size={22} /></span>
        <h2 className="mt-4 text-lg font-semibold">Resumo de {monthLabel}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">Os valores do painel refletem os lançamentos manuais e as contas ativas cadastradas.</p>
        <Link href="/transactions" className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-medium transition hover:bg-[#f6f7f3]"><Plus size={16} /> Registrar lançamento</Link>
      </section>

      <footer className="mt-auto pt-12 text-center text-xs text-muted-foreground">Feito para cuidar dos planos de vocês, um mês de cada vez.</footer>
    </main>
  );
}

function toCents(value: number | string | null): bigint {
  const normalized = String(value ?? "0").trim();
  const match = normalized.match(/^(-?)(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return BigInt(0);
  const cents = BigInt(match[2]) * BigInt(100) + BigInt((match[3] ?? "").padEnd(2, "0"));
  return match[1] ? -cents : cents;
}

function formatCents(value: bigint): string {
  const isNegative = value < BigInt(0);
  const absolute = isNegative ? -value : value;
  const whole = absolute / BigInt(100);
  const cents = String(absolute % BigInt(100)).padStart(2, "0");
  return `${isNegative ? "−" : ""}R$ ${new Intl.NumberFormat("pt-BR").format(whole)},${cents}`;
}
