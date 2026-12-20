import { MonthInsights, totals } from "./month-insights";
import { formatCents, toCents } from "@/lib/account-money";
import { UserPlus, Wallet } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";

import { MainNavigation } from "./main-navigation";
import { InstallApp } from "./install-app";
import { SessionActions } from "@/app/session-actions";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return <Suspense fallback={<main className="min-h-screen p-6" role="status">Carregando painel…</main>}><HomeContent /></Suspense>;
}

async function HomeContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const { data: members, error: membershipError } = await supabase
    .from("household_members")
    .select("id, role, user_id, display_name");
  const membership = members?.find((member) => member.user_id === claims.sub);
  if (membershipError || !members || !membership) redirect("/household/setup");

  const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const year = dateParts.find((part) => part.type === "year")?.value ?? "2026";
  const month = dateParts.find((part) => part.type === "month")?.value ?? "01";
  const monthStart = `${year}-${month}-01`;
  const nextMonthStart = new Date(Date.UTC(Number(year), Number(month), 1)).toISOString().slice(0, 10);
  const previousStart = new Date(Date.UTC(Number(year), Number(month) - 2, 1)).toISOString().slice(0, 10);
  const day = Number(dateParts.find((part) => part.type === "day")?.value);
  const days = Math.min(day, new Date(Date.UTC(Number(year), Number(month) - 1, 0)).getUTCDate());
  const previousEnd = previousStart.slice(0, 8) + String(days).padStart(2, "0");
  const [entriesResult, accountsResult, priorResult, categoriesResult] = await Promise.all([
    supabase.from("transactions").select("id, kind, amount, description, transaction_date, category_id, responsible_member_id", { count: "exact" })
      .gte("transaction_date", monthStart).lt("transaction_date", nextMonthStart)
      .order("transaction_date", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("accounts").select("id, owner_member_id, nickname, bank_name, current_balance, balance_updated_at", { count: "exact" }).eq("is_active", true).order("nickname"),
    supabase.from("transactions").select("kind, amount, transaction_date", { count: "exact" })
      .gte("transaction_date", previousStart).lte("transaction_date", previousEnd),
    supabase.from("categories").select("id, name", { count: "exact" }).eq("kind", "expense"),
  ]);
  const monthTransactions = entriesResult.data;
  const accounts = accountsResult.data;
  const transactionsError = entriesResult.error || entriesResult.count !== monthTransactions?.length;
  const accountsError = accountsResult.error || accountsResult.count !== accounts?.length;
  const accountBalance = (accounts ?? []).reduce((sum, account) => sum + toCents(account.current_balance), BigInt(0));
  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Fortaleza" }).format(new Date(`${monthStart}T12:00:00-03:00`));
  const { income, expenses, net } = totals(monthTransactions ?? []);
  const hasEntries = !transactionsError && !!monthTransactions?.length;
  const ratio = income > 0
    ? Number((expenses * BigInt(10000) + income / BigInt(2)) / income) / 100
    : null;
  const dateLabel = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-[#0c211a] text-white tabular-nums [overflow-wrap:anywhere] [&_:is(a,button,summary)]:touch-manipulation [&_:is(a,button,summary)]:scroll-mb-32 [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#c9ef61]">
      <a href="#resumo" className="sr-only focus:not-sr-only">Ir ao resumo</a>
      <header className="flex items-center justify-between px-6 pt-7 [&_button]:min-h-11">
        <p data-brand className="text-lg font-bold tracking-tight">Finanças a Dois<span className="ml-1 text-[#c9ef61]">•</span></p>
        <SessionActions />
      </header>
      <MainNavigation current="/" />
      <main id="resumo" className="pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
        <section className="relative isolate overflow-hidden px-6 pb-8 pt-8">
          <svg aria-hidden="true" className="absolute -right-24 top-0 -z-10 h-full w-[130%] opacity-[.13]" viewBox="0 0 440 320" fill="none">
            <path d="M-20 256C54 226 79 180 140 201s65 38 118-16 83-98 206-112" stroke="#d9fa7a" strokeWidth="2" />
            <path d="M-20 276C54 246 79 200 140 221s65 38 118-16 83-98 206-112" stroke="#d9fa7a" strokeWidth="2" />
          </svg>
          <h1 className="text-center text-[.68rem] font-bold tracking-[.24em] text-[#c4d1c7]">SALDO DOS DOIS</h1>
          {accountsError ? (
            <form action="/" className="mt-5 text-center text-sm">
              Não foi possível carregar todas as contas.{" "}
              <button className="min-h-11 cursor-pointer underline hover:text-teal-100" type="submit">Tentar novamente</button>
            </form>
          ) : accounts?.length ? (
            <p data-financial-value className="mt-2 text-center text-[clamp(3rem,13vw,4.3rem)] font-normal leading-none tracking-[-.07em]">{formatCents(accountBalance)}</p>
          ) : (
            <p className="mt-3 text-center text-2xl font-semibold">Nenhuma conta ativa</p>
          )}
          <p className="mt-2 text-center text-sm text-[#c2cec4]">{net >= 0 ? `${formatCents(net)} sobraram em ${monthLabel}` : `${formatCents(-net)} de déficit em ${monthLabel}`}</p>
          <div className="mt-9">
            <div className="flex items-end justify-between gap-3">
              <h2 className="text-sm font-medium">Renda comprometida</h2>
              <span className="text-3xl font-light">{ratio === null ? "—" : `${ratio.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`}</span>
            </div>
            <div aria-hidden="true" className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#c9ef61]" style={{ width: `${Math.min(100, ratio ?? 0)}%` }} /></div>
            <p className="mt-2 text-xs text-[#b5c4b8]">{formatCents(expenses)} em despesas neste mês</p>
          </div>
          <section aria-labelledby="meta-carro" className="mt-7 rounded-[1.35rem] border border-white/10 bg-white/[.06] p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id="meta-carro" className="text-sm font-medium">Entrada do carro</h2>
              <span className="text-2xl font-light text-[#c9ef61]">—</span>
            </div>
            <div aria-hidden="true" className="mt-3 h-[3px] rounded-full bg-white/15" />
            <p className="mt-2 text-xs text-[#b5c4b8]">A meta ainda não foi cadastrada.</p>
          </section>
        </section>
        <section className="rounded-t-[2rem] bg-[#eef1e9] px-5 pb-6 pt-6 text-[#17251d]">
          {!accountsError && !accounts?.length ? (
            <div className="mb-4 flex items-center gap-3 rounded-[1.4rem] bg-white p-4 shadow-sm">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e5f0d0] text-[#3d672e]"><Wallet aria-hidden="true" size={20} /></span>
              <div className="min-w-0 flex-1"><p className="font-semibold">Cadastre as contas do casal</p><p className="mt-0.5 text-xs text-[#6c756c]">Veja o saldo consolidado por aqui.</p></div>
              <Link href="/accounts" className="rounded-full bg-[#10251c] px-3 py-2 text-xs font-semibold text-white">Adicionar</Link>
            </div>
          ) : null}
          {!accountsError && !!accounts?.length && (
            <section aria-labelledby="contas-resumo" className="mb-4 rounded-[1.4rem] bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center justify-between gap-3"><h2 id="contas-resumo" className="font-semibold">Contas do casal</h2><Link href="/accounts" className="text-xs font-semibold text-[#607266]">Ver tudo</Link></div>
              <ul className="mt-2 divide-y divide-[#e8ebe5]">
                {accounts.map((account) => (
                  <li key={account.id} className="flex min-w-0 items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0"><p className="truncate text-sm font-medium">{account.nickname}</p><p className="truncate text-xs text-[#6c756c]">{account.bank_name} · {members.find((member) => member.id === account.owner_member_id)?.display_name ?? "Titular não identificado"}</p></div>
                    <p data-financial-value className="shrink-0 text-right text-sm font-semibold">{formatCents(toCents(account.current_balance))}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="rounded-[1.4rem] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Resumo de {monthLabel}</h2><Link href="/analytics" className="text-xs font-semibold text-[#607266]">Análise</Link></div>
          {!hasEntries ? (
            transactionsError ? (
              <form action="/" className="mt-4">
                Não foi possível carregar todos os lançamentos do mês.{" "}
                <button className="min-h-11 cursor-pointer underline hover:text-teal-800" type="submit">Tentar novamente</button>
              </form>
            ) : (
              <p className="mt-4 max-w-sm text-pretty text-sm text-[#6c756c]">
                Use Adicionar para registrar a primeira receita ou despesa do mês.
              </p>
            )
          ) : (
            <>
              <dl className="mt-4 grid grid-cols-3 gap-2 [&>div]:min-w-0 [&_dd]:truncate">
                <div>
                  <dt className="text-xs text-[#69756b]">Receitas</dt>
                  <dd data-financial-value className="mt-1 text-sm font-semibold">{formatCents(income)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#69756b]">Despesas</dt>
                  <dd data-financial-value className="mt-1 text-sm font-semibold">{formatCents(expenses)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#69756b]">{net < 0 ? "Déficit" : "Sobra"}</dt>
                  <dd data-financial-value className="mt-1 text-sm font-semibold">{formatCents(net)}</dd>
                </div>
              </dl>
            </>
          )}
          </div>
        {hasEntries && monthTransactions && (
          <MonthInsights
            entries={monthTransactions}
            members={members}
            categories={categoriesResult.error || categoriesResult.count !== categoriesResult.data?.length ? null : categoriesResult.data}
            previous={priorResult.error || priorResult.count !== priorResult.data?.length ? null : priorResult.data}
            previousStart={previousStart}
            currentStart={monthStart}
            days={days}
          />
        )}
        {hasEntries && (
          <section className="mt-4 rounded-[1.4rem] bg-white px-4 py-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-balance font-semibold">Últimas movimentações</h2>
              <Link href="/transactions#historico" className="inline-flex min-h-9 items-center text-xs font-semibold text-[#607266]">Ver tudo</Link>
            </div>
            <ul className="mt-2 divide-y divide-[#e7eae5]">
              {monthTransactions?.slice(0, 5).map((entry) => {
                const isIncome = entry.kind === "income";
                return (
                  <li key={entry.id} className="flex items-center gap-3 py-3">
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f0f2ed] text-xs font-semibold">{entry.description.split(/\s+/).slice(0, 2).map((part: string) => part[0]).join("").toLocaleUpperCase("pt-BR")}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{entry.description || (isIncome ? "Receita" : "Despesa")}</p>
                      <time className="text-xs text-[#7c857c]" dateTime={entry.transaction_date}>{dateLabel.format(new Date(entry.transaction_date))}, {members.find((member) => member.id === entry.responsible_member_id)?.display_name ?? "Casal"}</time>
                    </div>
                    <p data-financial-value className={`max-w-[46%] text-right text-sm font-semibold ${isIncome ? "text-[#288359]" : "text-[#17251d]"}`}>
                      <span className="sr-only">{isIncome ? "Receita" : "Despesa"} </span>
                      {isIncome ? "+" : "−"}{formatCents(toCents(entry.amount))}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        </section>
        {membership.role === "owner" && members.length < 2 && (
          <Link className="mx-5 mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#c9ef61] hover:underline" href="/household/invite">
            <UserPlus aria-hidden="true" size={18} /> Convidar membro
          </Link>
        )}
        <InstallApp />
      </main>
    </div>
  );
}
