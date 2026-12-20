import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Search } from "lucide-react";

import { formatCents, toCents } from "@/lib/account-money";
import { MonthInsights } from "../month-insights";
import { MainNavigation } from "../main-navigation";
import { SessionActions } from "../session-actions";
import { createClient } from "@/lib/supabase/server";

export default function AnalyticsPage() {
  return <Suspense fallback={<main className="min-h-dvh p-6" role="status">Carregando análise…</main>}><AnalyticsContent /></Suspense>;
}

async function AnalyticsContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "01";
  const year = Number(value("year"));
  const month = Number(value("month"));
  const day = Number(value("day"));
  const currentStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const nextStart = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const previousStart = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10);
  const previousEnd = `${previousStart.slice(0, 8)}${String(day).padStart(2, "0")}`;
  const [current, previous, categories, members] = await Promise.all([
    supabase.from("transactions").select("id, kind, amount, transaction_date, description, category_id, responsible_member_id")
      .gte("transaction_date", currentStart).lt("transaction_date", nextStart).order("transaction_date", { ascending: false }).limit(100),
    supabase.from("transactions").select("kind, amount, transaction_date")
      .gte("transaction_date", previousStart).lte("transaction_date", previousEnd),
    supabase.from("categories").select("id, name").eq("kind", "expense"),
    supabase.from("household_members").select("id, display_name").order("created_at"),
  ]);
  const entries = current.data ?? [];
  const expenses = entries.filter((entry) => entry.kind === "expense");
  const total = expenses.reduce((sum, entry) => sum + toCents(entry.amount), BigInt(0));
  const maxDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weekly = Array.from({ length: 7 }, () => BigInt(0));
  for (const entry of expenses) {
    const index = Math.min(6, Math.floor((Number(entry.transaction_date.slice(8)) - 1) / (maxDays / 7)));
    weekly[index] += toCents(entry.amount);
  }
  const points = (values: bigint[]) => {
    const peak = values.reduce((value, point) => point > value ? point : value, BigInt(0));
    return values.map((point, index) => {
      const x = 10 + index * 48;
      const y = peak === BigInt(0) ? 92 : 104 - Number(point * BigInt(62) / peak);
      return `${x},${y}`;
    }).join(" ");
  };
  const currentLine = points(weekly);
  const previousWeeks = Array.from({ length: 7 }, () => BigInt(0));
  for (const entry of previous.data ?? []) {
    if (entry.kind !== "expense") continue;
    const index = Math.min(6, Math.floor((Number(entry.transaction_date.slice(8)) - 1) / (new Date(Date.UTC(year, month - 1, 0)).getUTCDate() / 7)));
    previousWeeks[index] += toCents(entry.amount);
  }
  const previousLine = points(previousWeeks);
  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "America/Fortaleza" }).format(new Date(`${currentStart}T12:00:00-03:00`));
  const dateLabel = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" });
  const categoryById = new Map((categories.data ?? []).map((category) => [category.id, category.name]));
  const memberById = new Map((members.data ?? []).map((member) => [member.id, member.display_name]));

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[390px] overflow-hidden bg-[#0c211a] text-white [overflow-wrap:anywhere]">
      <a href="#historico" className="sr-only focus:not-sr-only">Ir ao histórico</a>
      <header className="flex items-center justify-between px-6 pt-7">
        <h1 className="text-2xl font-semibold tracking-tight">Análise</h1>
        <div className="flex items-center gap-2">
          <Link href="/transactions#historico" aria-label="Buscar lançamentos" className="grid size-11 place-items-center rounded-full border border-white/15 bg-white/10 text-white"><Search size={19} /></Link>
          <SessionActions />
        </div>
      </header>
      <main className="pb-[calc(7rem+env(safe-area-inset-bottom))]">
        <section className="px-5 pb-7 pt-7">
          <div aria-label="Período exibido" className="flex items-center justify-between rounded-full border border-white/10 bg-white/10 p-1 text-xs font-semibold text-[#e1e9e2]">
            <span className="flex-1 py-2 text-center">Dia</span><span className="flex-1 py-2 text-center">Semana</span><span aria-current="date" className="flex-1 rounded-full bg-[#c9ef61] py-2 text-center text-[#10251c]">Mês</span><span className="flex-1 py-2 text-center">Ano</span>
          </div>
          <p className="mt-7 text-center text-sm text-[#b9c7bc]">Total gasto em {monthLabel}</p>
          <p data-financial-value className="mt-1 text-center text-[clamp(2.7rem,12vw,3.8rem)] font-normal leading-none tracking-[-.07em]">{formatCents(total)}</p>
          <div className="relative mt-8 h-[205px] overflow-hidden">
            {expenses.length ? <span className="absolute left-[54%] top-1 z-10 rounded-full bg-[#c9ef61] px-3 py-1.5 text-xs font-bold text-[#10251c]">{formatCents(total)}</span> : null}
            <svg aria-label={`Evolução das despesas em ${monthLabel}`} className="h-full w-full overflow-visible" role="img" viewBox="0 0 300 150" preserveAspectRatio="none">
              <defs><linearGradient id="trendGlow" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#baff61" stopOpacity=".25" /><stop offset="1" stopColor="#baff61" stopOpacity="0" /></linearGradient></defs>
              <path d={`M${currentLine.replaceAll(" ", " L")} L298,148 L10,148 Z`} fill="url(#trendGlow)" />
              <polyline points={previousLine} fill="none" stroke="#39a58b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity=".75" />
              <polyline points={currentLine} fill="none" stroke="#c9ef61" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="154" y1="12" x2="154" y2="150" stroke="#c9ef61" strokeOpacity=".4" strokeDasharray="3 5" />
              <circle cx="154" cy="92" r="7" fill="#f5f7ed" stroke="#c9ef61" strokeWidth="3" />
            </svg>
          </div>
        </section>
        <section id="historico" className="scroll-mt-4 rounded-t-[2rem] bg-[#eef1e9] px-5 pb-8 pt-3 text-[#17251d]">
          <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#c4cbc2]" />
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Histórico</h2><Link href="/transactions#historico" className="text-xs font-medium text-[#748077]">Ver tudo</Link></div>
          {current.error ? <p className="mt-4 rounded-2xl bg-white p-4 text-sm">Não foi possível carregar os lançamentos.</p> : !expenses.length ? <p className="mt-4 rounded-2xl bg-white p-4 text-sm text-[#6c756c]">As despesas do mês aparecerão aqui.</p> : (
            <ul className="mt-2 divide-y divide-[#dce1d9]">
              {expenses.slice(0, 5).map((entry) => {
                const description = entry.description || "Despesa";
                const initials = description.split(/\s+/).slice(0, 2).map((part: string) => part[0]).join("").toLocaleUpperCase("pt-BR");
                return <li key={entry.id} className="flex items-center gap-3 py-3"><span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold shadow-sm">{initials}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{description}</p><p className="truncate text-[.68rem] text-[#768078]">{dateLabel.format(new Date(entry.transaction_date))}, {memberById.get(entry.responsible_member_id ?? "") ?? "Casal"}</p></div><div className="max-w-[42%] text-right"><p data-financial-value className="truncate text-sm font-semibold">− {formatCents(toCents(entry.amount))}</p><p className="truncate text-[.68rem] text-[#768078]">{categoryById.get(entry.category_id) ?? "Despesa"}</p></div></li>;
              })}
            </ul>
          )}
          {!current.error && !categories.error && !members.error && current.data && (
            <div className="mt-5 border-t border-[#dce1d9] pt-2">
              <MonthInsights entries={current.data} previous={previous.error ? null : previous.data ?? []} categories={categories.data ?? []} members={members.data ?? []} currentStart={currentStart} previousStart={previousStart} days={Math.min(day, maxDays)} />
            </div>
          )}
        </section>
      </main>
      <MainNavigation current="/analytics" />
    </div>
  );
}
