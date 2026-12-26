import { ChevronRight, Plus, Tags, Wallet } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { CategoryIcon } from "@/components/category-icon";
import { ContentSkeleton } from "@/components/content-skeleton";
import { HideableAmount } from "@/components/hideable-amount";
import { HouseholdChip } from "@/components/household-chip";
import { SessionActions } from "@/app/session-actions";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    <AppShell footer={<Suspense fallback={null}><HouseholdChip /></Suspense>}>
      <Suspense fallback={<ContentSkeleton />}><HomeContent /></Suspense>
    </AppShell>
  );
}

const zero = BigInt(0);
const pill = "flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink text-[13px] font-bold text-white";

async function HomeContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const now = new Date();
  const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza", year: "numeric", month: "2-digit" }).formatToParts(now);
  const year = dateParts.find((part) => part.type === "year")?.value ?? "2026";
  const month = dateParts.find((part) => part.type === "month")?.value ?? "01";
  const monthStart = `${year}-${month}-01`;
  const nextMonthStart = new Date(Date.UTC(Number(year), Number(month), 1)).toISOString().slice(0, 10);

  const [membersResult, monthResult, accountsResult, recentResult, categoriesResult] = await Promise.all([
    supabase.from("household_members").select("id, role, display_name, user_id").order("created_at"),
    supabase.from("transactions").select("kind, amount, category_id").gte("transaction_date", monthStart).lt("transaction_date", nextMonthStart),
    supabase.from("accounts").select("id, nickname, bank_name, current_balance, balance_updated_at, owner_member_id").eq("is_active", true),
    supabase.from("transactions").select("id, kind, amount, transaction_date, description, category_id, responsible_member_id").order("transaction_date", { ascending: false }).order("created_at", { ascending: false }).limit(5),
    supabase.from("categories").select("id, name, icon"),
  ]);
  const members = membersResult.data ?? [];
  const membership = members.find((member) => member.user_id === claims.sub);
  if (membersResult.error || !membership) redirect("/household/setup");

  const accounts = accountsResult.data ?? [];
  const categoryById = new Map((categoriesResult.data ?? []).map((category) => [category.id, category]));
  const memberById = new Map(members.map((member) => [member.id, firstName(member.display_name)]));
  const totals = { income: zero, expenses: zero };
  const byCategory = new Map<string, bigint>();
  for (const entry of monthResult.data ?? []) {
    const cents = toCents(entry.amount);
    if (entry.kind === "income") totals.income += cents;
    else {
      totals.expenses += cents;
      byCategory.set(entry.category_id, (byCategory.get(entry.category_id) ?? zero) + cents);
    }
  }
  const balance = accounts.reduce((sum, account) => sum + toCents(account.current_balance), zero);
  const stale = accounts
    .map((account) => ({ ...account, days: Math.floor((now.getTime() - new Date(account.balance_updated_at).getTime()) / 86400000) }))
    .filter((account) => account.days >= 30);
  const perMember = members
    .map((member) => ({ name: firstName(member.display_name), total: accounts.filter((account) => account.owner_member_id === member.id).reduce((sum, account) => sum + toCents(account.current_balance), zero) }))
    .filter((member) => member.name);
  const top = [...byCategory.entries()].sort((a, b) => (a[1] < b[1] ? 1 : -1)).slice(0, 3);
  const leftover = totals.income - totals.expenses;
  const committed = totals.income > zero ? Number((totals.expenses * BigInt(100)) / totals.income) : 0;
  const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "America/Fortaleza" }).format(now);
  const monthTitle = `${monthName[0]?.toLocaleUpperCase("pt-BR")}${monthName.slice(1)} de ${year}`;
  const hour = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Fortaleza" }).format(now));
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const name = firstName(membership.display_name);
  const accountsLabel = `${accounts.length} ${accounts.length === 1 ? "conta ativa" : "contas ativas"}${stale.length ? `, ${stale.length} sem atualizar` : ""}`;
  const failed = Boolean(monthResult.error);

  return (
    <div>
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-full bg-lime font-extrabold md:hidden">{name[0]?.toLocaleUpperCase("pt-BR") ?? "F"}</span>
          <div className="md:hidden">
            <p className="text-xs text-muted-foreground">Oi, {name || "vocês"}</p>
            <h1 className="text-base font-extrabold">{greeting}</h1>
          </div>
          <div className="hidden md:block">
            <p className="text-[32px] leading-tight font-extrabold tracking-tight">{greeting}, {name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{monthTitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <SessionActions iconOnly />
          <Link href="/transactions#novo" className="hidden h-12 items-center gap-2 rounded-full bg-lime px-6 text-[13px] font-extrabold tracking-[0.06em] uppercase md:inline-flex"><Plus size={18} strokeWidth={2.4} aria-hidden="true" />Lançar gasto</Link>
        </div>
      </header>

      {(monthResult.error || accountsResult.error) ? <p className="mt-4 rounded-2xl bg-surface px-4 py-3 text-sm text-muted-foreground">Não foi possível carregar parte do resumo.</p> : null}

      <div className="mt-5 grid gap-3 md:mt-7 md:gap-6 lg:grid-cols-12">
        <section aria-label="Saldo total" className="flex min-h-[168px] flex-col rounded-[28px] bg-lime px-5 py-[18px] md:min-h-[232px] md:rounded-[32px] md:p-7 lg:col-span-7">
          <HideableAmount label="Saldo total" value={accountsResult.error ? "—" : money(balance)} chip="CASAL" />
          <p className="mt-1.5 text-xs md:hidden">{accountsLabel}</p>
          <ul className="mt-3 hidden flex-wrap gap-2 md:flex">
            {perMember.map((member) => <li key={member.name} className="rounded-full border-[1.5px] border-ink px-3.5 py-1.5 text-[13px] font-bold">{member.name} <b className="font-extrabold">{money(member.total)}</b></li>)}
          </ul>
        </section>

        <div className="flex gap-2 md:hidden">
          <Link href="/transactions#novo" className={pill}><Plus size={18} aria-hidden="true" />Lançar</Link>
          <Link href="/accounts" className={pill}><Wallet size={18} aria-hidden="true" />Contas</Link>
          <Link href="/categories" className={pill}><Tags size={18} aria-hidden="true" />Categorias</Link>
        </div>

        <Link href="/transactions#historico" className="mt-0.5 flex h-[76px] items-center gap-3 rounded-[22px] bg-ink pr-4 pl-5 text-white md:hidden">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-base font-extrabold">Sobra do mês, {failed ? "—" : money(leftover)}</span>
            <span className="mt-0.5 block text-xs text-white/75">Receitas menos despesas de {monthName}</span>
          </span>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lime text-ink"><ChevronRight size={20} strokeWidth={2.4} aria-hidden="true" /></span>
        </Link>

        <section aria-label="Sobra do mês" className="hidden flex-col rounded-[32px] bg-ink p-7 text-white md:flex lg:col-span-5">
          <p className="text-sm font-semibold text-white/75">Sobra de {monthName}</p>
          <p className="text-5xl font-extrabold tracking-tight">{failed ? "—" : money(leftover)}</p>
          <svg aria-hidden="true" className="mt-4 h-2.5 w-full" viewBox="0 0 100 10" preserveAspectRatio="none"><rect width="100" height="10" rx="2" fill="#ffffff" fillOpacity=".18" /><rect width={Math.min(committed, 100)} height="10" rx="2" fill="#bfe40f" /></svg>
          <p className="mt-3 text-[13px] leading-5 text-white/75">{committed}% da renda do mês já foi usada.</p>
          <Link href="/transactions#historico" className="mt-auto flex h-12 items-center justify-center rounded-full bg-lime text-[13px] font-extrabold tracking-[0.06em] text-ink uppercase">Ver lançamentos</Link>
        </section>
      </div>

      <div className="mt-5 grid gap-6 md:mt-6 lg:grid-cols-12">
        <section aria-label="Movimentações" className="lg:col-span-7">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 className="text-lg font-extrabold md:text-xl">Movimentações</h2>
            <Link href="/transactions#historico" className="text-[13px] font-bold">Ver tudo</Link>
          </div>
          {(recentResult.data ?? []).length ? (
            <ul className="space-y-2">
              {(recentResult.data ?? []).map((entry) => {
                const income = entry.kind === "income";
                const category = categoryById.get(entry.category_id);
                const who = entry.responsible_member_id ? memberById.get(entry.responsible_member_id) ?? "Membro" : "Casal";
                return (
                  <li key={entry.id} className="flex h-16 items-center gap-3 rounded-[18px] bg-surface px-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white"><CategoryIcon name={category?.icon} /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-bold">{entry.description}</span><span className="block truncate text-xs text-muted-foreground">{who}, {shortDate(entry.transaction_date)}</span></span>
                    <span data-financial-value className={`shrink-0 text-sm font-extrabold ${income ? "text-positive" : ""}`}>{income ? "+ " : "- "}{money(toCents(entry.amount))}</span>
                  </li>
                );
              })}
            </ul>
          ) : <p className="rounded-[18px] bg-surface px-4 py-6 text-center text-sm text-muted-foreground">Os lançamentos aparecem aqui assim que vocês registrarem o primeiro.</p>}
          {membership.role === "owner" && members.length < 2 ? <Link href="/household/invite" className="mt-4 inline-flex h-12 items-center rounded-full border-[1.5px] border-ink px-5 text-sm font-bold">Convidar membro</Link> : null}
        </section>

        <div className="hidden flex-col gap-4 md:flex lg:col-span-5">
          <section className="rounded-[28px] bg-surface p-[22px]">
            <h2 className="mb-3.5 text-lg font-extrabold">Maiores gastos do mês</h2>
            {top.length ? (
              <ul className="space-y-2">
                {top.map(([id, total]) => (
                  <li key={id} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-destructive-soft text-destructive"><CategoryIcon name={categoryById.get(id)?.icon} /></span>
                    <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{categoryById.get(id)?.name ?? "Categoria"}</span>
                    <span data-financial-value className="text-sm font-extrabold">{money(total)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Nenhuma despesa neste mês.</p>}
          </section>
          <section className="rounded-[28px] bg-ink p-[22px] text-white">
            <h2 className="text-lg font-extrabold">{stale.length ? `${stale.length} ${stale.length === 1 ? "conta" : "contas"} sem atualizar` : "Contas em dia"}</h2>
            <p className="mt-1.5 mb-4 text-[13px] leading-5 text-white/75">{stale.length ? stale.slice(0, 3).map((account) => `${account.nickname}, há ${account.days} dias.`).join(" ") : "Todos os saldos foram atualizados nos últimos 30 dias."}</p>
            <Link href="/accounts" className="flex h-12 items-center justify-center rounded-full bg-lime text-[13px] font-extrabold tracking-[0.06em] text-ink uppercase">Revisar contas</Link>
          </section>
        </div>
      </div>
    </div>
  );
}

function firstName(value: string | null) {
  return String(value ?? "").trim().split(/\s+/)[0] ?? "";
}

function shortDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "America/Fortaleza" }).format(new Date(`${value}T12:00:00-03:00`)).replace(".", "").replace(" de ", " ");
}

function toCents(value: number | string | null): bigint {
  const match = String(value ?? "0").trim().match(/^(-?)(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return zero;
  const cents = BigInt(match[2]) * BigInt(100) + BigInt((match[3] ?? "").padEnd(2, "0"));
  return match[1] ? -cents : cents;
}

function money(value: bigint): string {
  const absolute = value < zero ? -value : value;
  return `${value < zero ? "−" : ""}R$ ${new Intl.NumberFormat("pt-BR").format(absolute / BigInt(100))},${String(absolute % BigInt(100)).padStart(2, "0")}`;
}
