import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { formatCents, toCents } from "@/lib/account-money";
import { MonthInsights } from "../month-insights";
import { AppShell } from "@/components/app-shell";
import { HouseholdChip } from "@/components/household-chip";
import { ContentSkeleton } from "@/components/content-skeleton";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";

export default function AnalyticsPage() {
  return <AppShell footer={<Suspense fallback={null}><HouseholdChip /></Suspense>}><Suspense fallback={<ContentSkeleton />}><AnalyticsContent /></Suspense></AppShell>;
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
    <div className="space-y-8">
      <PageHeader title="Análise" description={`Resumo das despesas de ${monthLabel.split(" ")[0]}.`} />
      <div className="grid gap-6 lg:grid-cols-12">
        <section aria-label="Evolução das despesas" className="rounded-[32px] bg-ink p-5 text-white md:p-6 lg:col-span-7">
          <p className="text-sm font-semibold text-white/75">Total gasto em {monthLabel}</p>
          <p data-financial-value className="mt-1 text-[38px] leading-tight font-extrabold tracking-tight md:text-5xl">{formatCents(total)}</p>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-white/75">
            <span className="inline-flex items-center gap-2"><i className="inline-block h-1 w-5 rounded-full bg-lime" /> Este mês</span>
            <span className="inline-flex items-center gap-2"><i className="inline-block h-1 w-5 rounded-full bg-[#3f9fd9]" /> Mês anterior</span>
          </div>
          <div className="mt-6 h-32 md:h-56">
            {expenses.length ? (
              <svg aria-label={`Evolução semanal das despesas em ${monthLabel}`} className="h-full w-full overflow-visible" role="img" viewBox="0 0 300 150" preserveAspectRatio="none">
                <defs><linearGradient id="trendGlow" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#bfe40f" stopOpacity=".3" /><stop offset="1" stopColor="#bfe40f" stopOpacity="0" /></linearGradient></defs>
                <path d={`M${currentLine.replaceAll(" ", " L")} L298,148 L10,148 Z`} fill="url(#trendGlow)" />
                <polyline points={previousLine} fill="none" stroke="#3f9fd9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity=".85" vectorEffect="non-scaling-stroke" />
                <polyline points={currentLine} fill="none" stroke="#bfe40f" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            ) : <p className="pt-16 text-center text-sm text-white/75">As despesas do mês aparecerão aqui.</p>}
          </div>
        </section>

        <section id="historico" aria-label="Histórico" className="scroll-mt-6 lg:col-span-5">
          <div className="mb-3 flex items-baseline justify-between"><h2 className="font-display text-[28px] leading-none">Histórico</h2><Link href="/transactions#historico" className="text-sm font-bold underline-offset-4 hover:underline">Ver tudo</Link></div>
          {current.error ? <p className="rounded-2xl bg-surface p-4 text-sm">Não foi possível carregar os lançamentos.</p> : !expenses.length ? <p className="rounded-2xl bg-surface p-4 text-sm text-muted-foreground">As despesas do mês aparecerão aqui.</p> : (
            <ul className="space-y-2">
              {expenses.slice(0, 5).map((entry) => {
                const description = entry.description || "Despesa";
                const initials = description.split(/\s+/).slice(0, 2).map((part: string) => part[0]).join("").toLocaleUpperCase("pt-BR");
                return (
                  <li key={entry.id} className="flex items-center gap-3 rounded-[1.25rem] bg-surface px-4 py-3">
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-xs font-extrabold">{initials}</span>
                    <div className="min-w-0 flex-1"><p className="truncate text-[15px] font-bold">{description}</p><p className="truncate text-xs text-muted-foreground">{dateLabel.format(new Date(entry.transaction_date))}, {memberById.get(entry.responsible_member_id ?? "") ?? "Casal"}</p></div>
                    <div className="max-w-[42%] text-right"><p data-financial-value className="truncate text-sm font-extrabold">− {formatCents(toCents(entry.amount))}</p><p className="truncate text-xs text-muted-foreground">{categoryById.get(entry.category_id) ?? "Despesa"}</p></div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {!current.error && !categories.error && !members.error && current.data ? (
        <MonthInsights entries={current.data} previous={previous.error ? null : previous.data ?? []} categories={categories.data ?? []} members={members.data ?? []} currentStart={currentStart} previousStart={previousStart} days={Math.min(day, maxDays)} />
      ) : null}
    </div>
  );
}
