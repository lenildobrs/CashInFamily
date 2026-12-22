import { ArrowDownLeft, ArrowUpRight, ChevronRight, Percent, Plus, Tags, UserPlus, Wallet } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { ContentSkeleton } from "@/components/content-skeleton";
import { SessionActions } from "@/app/session-actions";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return <AppShell><Suspense fallback={<ContentSkeleton />}><HomeContent /></Suspense></AppShell>;
}

async function HomeContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const year = dateParts.find((part) => part.type === "year")?.value ?? "2026";
  const month = dateParts.find((part) => part.type === "month")?.value ?? "01";
  const monthStart = `${year}-${month}-01`;
  const nextMonthStart = new Date(Date.UTC(Number(year), Number(month), 1)).toISOString().slice(0, 10);
  const [{ data: membership, error: membershipError }, { data: monthTransactions, error: transactionsError }, { data: accounts, error: accountsError }, { data: recent }] = await Promise.all([
    supabase.from("household_members").select("id, role, household_id, display_name").eq("user_id", claims.sub).maybeSingle(),
    supabase.from("transactions").select("kind, amount").gte("transaction_date", monthStart).lt("transaction_date", nextMonthStart),
    supabase.from("accounts").select("current_balance").eq("is_active", true),
    supabase.from("transactions").select("id, kind, amount, transaction_date, description").order("transaction_date", { ascending: false }).order("created_at", { ascending: false }).limit(5),
  ]);
  if (membershipError || !membership) redirect("/household/setup");
  const transactionTotals = (monthTransactions ?? []).reduce((totals, transaction) => {
    const amountInCents = toCents(transaction.amount);
    if (transaction.kind === "income") totals.income += amountInCents;
    else totals.expenses += amountInCents;
    return totals;
  }, { income: BigInt(0), expenses: BigInt(0) });
  const accountBalance = (accounts ?? []).reduce((sum, account) => sum + toCents(account.current_balance), BigInt(0));
  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Fortaleza" }).format(new Date(`${monthStart}T12:00:00-03:00`));
  const hour = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Fortaleza" }).format(new Date()));
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const firstName = String(membership.display_name ?? "").trim().split(/\s+/)[0];
  const leftover = transactionTotals.income - transactionTotals.expenses;
  const committed = transactionTotals.income > BigInt(0)
    ? `${(Number(transactionTotals.expenses * BigInt(10000) / transactionTotals.income) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
    : "0,00%";
  const failed = Boolean(transactionsError);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{firstName ? `Oi, ${firstName}` : "Oi"}</p>
          <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{greeting}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link className={`${buttonVariants()} hidden md:inline-flex`} href="/transactions"><Plus size={18} strokeWidth={2.4} aria-hidden="true" /> Lançar gasto</Link>
          <div className="md:hidden"><SessionActions /></div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        <section aria-label="Saldo total" className="flex min-h-48 flex-col rounded-[2rem] bg-lime p-6 text-ink lg:col-span-7 md:min-h-56 md:p-8">
          <div className="flex items-center justify-between gap-3 text-sm font-semibold">
            <span>Saldo das contas</span>
            <span className="rounded-full border-[1.5px] border-ink px-3 py-1 text-xs font-extrabold tracking-wide">{(accounts ?? []).length} {(accounts ?? []).length === 1 ? "conta ativa" : "contas ativas"}</span>
          </div>
          <p className="mt-auto pt-8 text-4xl font-extrabold tracking-tight md:text-6xl">{accountsError ? "—" : formatCents(accountBalance)}</p>
        </section>

        <div className="flex justify-between gap-2 md:hidden">
          <Link className={`${buttonVariants({ variant: "dark" })} flex-1`} href="/transactions"><Plus size={18} aria-hidden="true" /> Lançar</Link>
          <Link className={`${buttonVariants({ variant: "dark" })} flex-1`} href="/accounts"><Wallet size={18} aria-hidden="true" /> Contas</Link>
          <Link className={`${buttonVariants({ variant: "dark" })} flex-1`} href="/categories"><Tags size={18} aria-hidden="true" /> Categorias</Link>
        </div>

        <Link href="/transactions" className="group flex min-h-24 items-center gap-4 rounded-[1.75rem] bg-ink p-6 text-white lg:col-span-5 lg:min-h-56 lg:flex-col lg:items-start lg:justify-between">
          <span className="flex-1 lg:flex-none">
            <span className="block text-sm font-semibold text-white/75">Sobra de {monthLabel}</span>
            <span className="mt-1 block text-3xl font-extrabold tracking-tight md:text-4xl">{failed ? "—" : formatCents(leftover)}</span>
            <span className="mt-1 block text-xs text-white/75">Receitas menos despesas neste mês</span>
          </span>
          <span className="flex size-11 items-center justify-center rounded-full bg-lime text-ink transition-transform group-hover:translate-x-0.5"><ChevronRight size={22} strokeWidth={2.4} aria-hidden="true" /></span>
        </Link>
      </div>

      {(transactionsError || accountsError) ? <p className="rounded-2xl border border-border bg-white px-4 py-3 text-sm text-muted-foreground">Não foi possível carregar parte do resumo. Confira se as migrações pendentes foram aplicadas ao Supabase.</p> : null}

      <section aria-label="Resumo do mês" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat icon={ArrowDownLeft} label="Receitas" value={failed ? "—" : formatCents(transactionTotals.income)} />
        <Stat icon={ArrowUpRight} label="Despesas" value={failed ? "—" : formatCents(transactionTotals.expenses)} />
        <Stat icon={Percent} label="Renda comprometida" value={failed ? "—" : committed} className="col-span-2 lg:col-span-1" />
      </section>

      <section aria-label="Movimentações recentes">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-extrabold">Movimentações</h2>
          <Link className="text-sm font-bold underline-offset-4 hover:underline" href="/transactions">Ver tudo</Link>
        </div>
        {(recent ?? []).length ? (
          <ul className="space-y-2">
            {(recent ?? []).map((transaction) => {
              const isIncome = transaction.kind === "income";
              const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "America/Fortaleza" }).format(new Date(`${transaction.transaction_date}T12:00:00-03:00`));
              return (
                <li key={transaction.id} className="flex h-16 items-center gap-3 rounded-[1.25rem] bg-surface px-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white">{isIncome ? <ArrowDownLeft size={20} aria-hidden="true" /> : <ArrowUpRight size={20} aria-hidden="true" />}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-bold">{transaction.description}</span><span className="block text-xs text-muted-foreground">{date}</span></span>
                  <span className={`text-sm font-extrabold ${isIncome ? "text-positive" : ""}`}>{isIncome ? "+ " : "- "}{formatCents(toCents(transaction.amount))}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-[1.75rem] border border-dashed border-border px-6 py-10 text-center">
            <p className="text-sm text-muted-foreground">Os lançamentos aparecem aqui assim que vocês registrarem o primeiro.</p>
            <Link className={`${buttonVariants({ variant: "dark" })} mt-4`} href="/transactions"><Plus size={16} aria-hidden="true" /> Registrar lançamento</Link>
          </div>
        )}
      </section>

      {membership.role === "owner" ? (
        <Link className={`${buttonVariants({ variant: "outline" })} self-start`} href="/household/invite"><UserPlus size={18} aria-hidden="true" /> Convidar membro</Link>
      ) : null}
    </div>
  );
}

function Stat({ icon: Icon, label, value, className = "" }: { icon: typeof Wallet; label: string; value: string; className?: string }) {
  return (
    <article className={`rounded-3xl bg-surface p-5 ${className}`}>
      <div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{label}</p><span className="flex size-9 items-center justify-center rounded-xl bg-ink text-white"><Icon size={18} aria-hidden="true" /></span></div>
      <p className="mt-4 text-2xl font-extrabold tracking-tight">{value}</p>
    </article>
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
