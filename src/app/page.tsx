import { MonthInsights, totals } from "./month-insights";
import { formatCents, toCents } from "@/lib/account-money";
import { ArrowDownLeft, ArrowUpRight, ChevronRight, UserPlus } from "lucide-react";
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
    supabase.from("accounts").select("current_balance", { count: "exact" }).eq("is_active", true),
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
    <div className="min-h-dvh bg-[#f5f8f7] text-[#103835] tabular-nums [overflow-wrap:anywhere] [&_:is(a,button,summary)]:touch-manipulation [&_:is(a,button,summary)]:scroll-mb-32 [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#b65a14]">
      <a href="#resumo" className="sr-only focus:not-sr-only">Ir ao resumo</a>
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-4 sm:px-8 sm:py-6 [&_summary]:min-h-11 [&_summary]:content-center [&_summary]:text-[#103835] [&_button]:min-h-11">
        <div className="flex items-center gap-2 text-lg font-bold tracking-tight" translate="no">
          <svg aria-hidden="true" width="40" height="32" viewBox="0 0 40 32" fill="none" strokeWidth="4">
            <circle cx="14" cy="16" r="11" stroke="#103835" />
            <circle cx="26" cy="16" r="11" stroke="#13977d" />
          </svg>
          Finanças a Dois
        </div>
        <SessionActions />
      </header>
      <MainNavigation current="/" />
      <main id="resumo" className="mx-auto max-w-5xl px-4 pb-[calc(8rem+env(safe-area-inset-bottom))] sm:px-8 md:pb-12">
        <section className="relative isolate overflow-hidden rounded-[1.6rem] bg-[#063e3b] px-5 py-6 text-white sm:p-9">
          <svg aria-hidden="true" className="absolute -right-10 -top-8 -z-10 h-48 w-2/5 opacity-35 sm:h-64 sm:opacity-60" viewBox="0 0 300 220" fill="none" stroke="#72e2ba">
            {Array.from({ length: 28 }, (_, index) => (
              <ellipse key={index} cx="176" cy="91" rx="144" ry={38 + index} transform={`rotate(${index * 4 - 70} 176 91)`} />
            ))}
          </svg>
          <h1 className="font-medium text-[#c7e6dc]">Saldo das contas ativas</h1>
          {accountsError ? (
            <form action="/" className="mt-3">
              Não foi possível carregar todas as contas.{" "}
              <button className="min-h-11 cursor-pointer underline hover:text-teal-100" type="submit">Tentar novamente</button>
            </form>
          ) : accounts?.length ? (
            <p className="mt-2 text-[clamp(1.75rem,8vw,3.5rem)] font-semibold leading-tight tracking-tight">{formatCents(accountBalance)}</p>
          ) : (
            <p className="mt-2 text-xl">Nenhuma conta ativa</p>
          )}
          <Link href="/accounts" className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#8bf0ca] hover:underline">
            {accountsError || accounts?.length ? "Ver contas" : "Adicionar conta"} <ChevronRight aria-hidden="true" size={16} />
          </Link>
        </section>
        <section className="mt-6 rounded-2xl border border-[#d8e4e1] bg-white p-5 sm:p-8">
          <h2 className="text-xl font-semibold tracking-tight first-letter:uppercase">{monthLabel}</h2>
          {!hasEntries ? (
            transactionsError ? (
              <form action="/" className="mt-4">
                Não foi possível carregar todos os lançamentos do mês.{" "}
                <button className="min-h-11 cursor-pointer underline hover:text-teal-800" type="submit">Tentar novamente</button>
              </form>
            ) : (
              <p className="mt-4 max-w-sm text-pretty text-[#476460]">
                Use Adicionar para registrar a primeira receita ou despesa do mês.
              </p>
            )
          ) : (
            <>
              <dl className="mt-4 grid gap-4 sm:grid-cols-3 max-sm:[&>div]:flex max-sm:[&>div]:flex-wrap max-sm:[&>div]:items-baseline max-sm:[&>div]:justify-between">
                <div>
                  <dt className="flex items-center gap-1 text-sm text-[#006554]"><ArrowDownLeft aria-hidden="true" size={18} />Receitas</dt>
                  <dd className="mt-1 font-semibold sm:text-xl">{formatCents(income)}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1 text-sm text-[#a43f26]"><ArrowUpRight aria-hidden="true" size={18} />Despesas</dt>
                  <dd className="mt-1 font-semibold sm:text-xl">{formatCents(expenses)}</dd>
                </div>
                <div>
                  <dt className="text-sm text-[#476460]">{net < 0 ? "Déficit do mês" : "Sobra do mês"}</dt>
                  <dd className="mt-1 font-semibold sm:text-xl">{formatCents(net)}</dd>
                </div>
              </dl>
              <div className="mt-6 text-sm">
                {ratio === null ? "Sem receita registrada para calcular o percentual gasto." : (
                  <>
                    <div className="flex flex-wrap justify-between gap-1">
                      <span>Renda comprometida</span>
                      <strong>{ratio.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%</strong>
                    </div>
                    <svg aria-hidden="true" className="mt-2 h-2 w-full rounded-full bg-[#dceae6]">
                      <rect width={`${Math.min(100, ratio)}%`} height="100%" fill={net < 0 ? "#b85132" : "#007963"} />
                    </svg>
                  </>
                )}
              </div>
            </>
          )}
        </section>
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
          <section className="mt-7 px-1 sm:px-3">
            <h2 className="text-balance text-lg font-semibold tracking-tight">Últimos lançamentos do mês</h2>
            <ul className="mt-2 divide-y divide-[#d8e4e1]">
              {monthTransactions?.slice(0, 5).map((entry) => {
                const isIncome = entry.kind === "income";
                const Icon = isIncome ? ArrowDownLeft : ArrowUpRight;
                return (
                  <li key={entry.id} className="flex items-center gap-3 py-4">
                    <Icon aria-hidden="true" size={20} className={isIncome ? "shrink-0 text-[#006554]" : "shrink-0 text-[#a43f26]"} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{entry.description || (isIncome ? "Receita" : "Despesa")}</p>
                      <time className="text-sm text-[#476460]" dateTime={entry.transaction_date}>{dateLabel.format(new Date(entry.transaction_date))}</time>
                    </div>
                    <p className={`max-w-[50%] text-right font-semibold ${isIncome ? "text-[#006554]" : "text-[#a43f26]"}`}>
                      <span className="sr-only">{isIncome ? "Receita" : "Despesa"} </span>
                      {isIncome ? "+" : "−"}{formatCents(toCents(entry.amount))}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {membership.role === "owner" && members.length < 2 && (
          <Link className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#006554] hover:underline" href="/household/invite">
            <UserPlus aria-hidden="true" size={18} /> Convidar membro
          </Link>
        )}
        <InstallApp />
      </main>
    </div>
  );
}
