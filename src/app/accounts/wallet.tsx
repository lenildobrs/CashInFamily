"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, Plus } from "lucide-react";

import {
  AccountStatusForm,
  CreateAccountForm,
  EditAccountForm,
  UpdateBalanceForm,
  accountTypeLabels,
  formatCurrency,
  type Account,
  type HouseholdMember,
} from "./account-manager";

export type Movement = { id: string; kind: "income" | "expense"; amount: number | string; transaction_date: string; description: string; account_id: string | null };

const HIDDEN = "R$ ••••••";
const circle = "flex size-9 cursor-pointer items-center justify-center rounded-full bg-ink text-lime";

export function AccountWallet({ accounts, members, nowMs, movements }: { accounts: Account[]; members: HouseholdMember[]; nowMs: number; movements: Movement[] }) {
  const age = (account: Account) => Math.floor((nowMs - new Date(account.balance_updated_at).getTime()) / 86400000);
  const active = accounts.filter((account) => account.is_active);
  const inactive = accounts.filter((account) => !account.is_active);
  const oldestFirst = [...active].sort((a, b) => age(b) - age(a));
  const [selectedId, setSelectedId] = useState(oldestFirst[0]?.id ?? "");
  const [show, setShow] = useState(true);
  const [creating, setCreating] = useState(accounts.length === 0);
  const [editingBalance, setEditingBalance] = useState(false);

  const selected = active.find((account) => account.id === selectedId) ?? active[0];
  const behind = active.filter((account) => account.id !== selected?.id).slice(0, 2);
  const holder = (account: Account) => members.find((member) => member.id === account.owner_member_id)?.display_name ?? "Membro da casa";
  const value = (amount: number | string) => (show ? formatCurrency(amount) : HIDDEN);
  const select = (id: string) => { setSelectedId(id); setEditingBalance(false); };
  const updatedLabel = (account: Account) => { const days = age(account); return days <= 0 ? "Atualizada hoje" : `Atualizada há ${days} ${days === 1 ? "dia" : "dias"}`; };

  return (
    <div>
      <div className="flex h-11 items-center justify-between">
        <Link href="/" aria-label="Voltar ao painel" className={circle}><ChevronLeft size={20} strokeWidth={2.4} aria-hidden="true" /></Link>
        <h1 className="text-xl font-extrabold">Contas</h1>
        <button type="button" aria-expanded={creating} aria-label="Adicionar conta" className={circle} onClick={() => setCreating((current) => !current)}><Plus size={20} strokeWidth={2.4} aria-hidden="true" /></button>
      </div>

      {creating ? <div className="mt-4"><CreateAccountForm members={members} /></div> : null}

      {selected ? (
        <>
          <div className="mt-6">
            {behind.map((account, index) => (
              <button key={account.id} type="button" onClick={() => select(account.id)} className={`relative block h-[190px] w-full cursor-pointer rounded-[26px] px-5 py-4 text-left align-top ${index === 0 ? "bg-lime" : "-mt-[134px] bg-lime-soft"}`}>
                <span className="absolute inset-x-5 top-4 block">
                  <span className="flex items-baseline justify-between gap-2"><span className="truncate text-[13px] font-bold">{account.bank_name}, {account.nickname}</span><span data-financial-value className="shrink-0 text-sm font-extrabold">{value(account.current_balance)}</span></span>
                  <span className="mt-0.5 block text-[11px]">{updatedLabel(account)}</span>
                </span>
              </button>
            ))}
            <article className={`relative h-[196px] overflow-hidden rounded-[26px] bg-ink px-5 py-4 text-white ${behind.length ? "-mt-[134px]" : ""}`}>
              <span aria-hidden="true" className="font-display absolute -bottom-8 -left-1.5 text-[132px] leading-none text-white/[0.07] lowercase">finhome</span>
              <div className="relative flex justify-between gap-3 text-[13px] font-bold"><span className="truncate">{selected.bank_name}, {selected.nickname}</span><span className="shrink-0 font-semibold text-white/80">{holder(selected)}</span></div>
              <div className="relative mt-7">
                <p className="text-xs text-white/75">Saldo atual</p>
                <p data-financial-value className="text-[34px] leading-tight font-extrabold tracking-tight">{value(selected.current_balance)}</p>
                {age(selected) >= 30
                  ? <span className="mt-2 inline-block rounded-full bg-amber-300 px-2.5 py-1 text-[11px] font-extrabold text-ink">Sem atualizar há {age(selected)} dias</span>
                  : <span className="mt-2 block text-[11px] text-white/75">{updatedLabel(selected)}</span>}
              </div>
            </article>
          </div>

          {active.length > 1 ? (
            <div className="mt-3 flex items-center justify-center">
              {active.map((account) => (
                <button key={account.id} type="button" aria-label={`Ver ${account.nickname}`} aria-pressed={account.id === selected.id} onClick={() => select(account.id)} className="group flex h-6 cursor-pointer items-center px-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-ink/25 transition-all group-aria-pressed:w-[22px] group-aria-pressed:bg-ink" />
                </button>
              ))}
            </div>
          ) : null}

          <section className="mt-4 rounded-[22px] bg-surface px-[18px] py-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-extrabold">Detalhes da conta</h2>
              <button type="button" role="switch" aria-checked={show} onClick={() => setShow((current) => !current)} className="group flex cursor-pointer items-center gap-2 text-[11px] font-bold text-muted-foreground">
                Mostrar
                <span className="flex h-6 w-10 rounded-full bg-ink/30 p-[3px] group-aria-checked:justify-end group-aria-checked:bg-ink"><span className="size-[18px] rounded-full bg-white group-aria-checked:bg-lime" /></span>
              </button>
            </div>
            <dl className="mt-3 space-y-1.5 text-[13px]">
              <div className="flex justify-between"><dt className="text-muted-foreground">Titular</dt><dd className="font-bold">{holder(selected)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Tipo</dt><dd className="font-bold">{accountTypeLabels[selected.type]}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Última atualização</dt><dd className="font-bold">{new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "America/Fortaleza" }).format(new Date(selected.balance_updated_at))}</dd></div>
            </dl>
            {editingBalance
              ? <UpdateBalanceForm key={selected.id} account={selected} idPrefix="wallet-balance" />
              : <button type="button" onClick={() => setEditingBalance(true)} className="mt-3.5 h-12 w-full cursor-pointer rounded-full bg-lime text-[13px] font-extrabold tracking-[0.06em] uppercase">Atualizar saldo</button>}
            <details key={`edit-${selected.id}`} className="mt-3 border-t border-ink/10 pt-3">
              <summary className="cursor-pointer text-sm font-bold text-muted-foreground">Editar dados da conta</summary>
              <EditAccountForm account={selected} members={members} />
              <AccountStatusForm account={selected} />
            </details>
          </section>

          <section className="mt-5">
            <h2 className="mb-2.5 text-[17px] font-extrabold">Movimentações da conta</h2>
            {movements.some((entry) => entry.account_id === selected.id) ? (
              <ul className="space-y-2">
                {movements.filter((entry) => entry.account_id === selected.id).slice(0, 4).map((entry) => (
                  <li key={entry.id} className="flex h-16 items-center gap-3 rounded-[18px] bg-surface px-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white">{entry.kind === "income" ? <ArrowDownLeft size={20} aria-hidden="true" /> : <ArrowUpRight size={20} aria-hidden="true" />}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-bold">{entry.description}</span><span className="block text-xs text-muted-foreground">{new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "America/Fortaleza" }).format(new Date(`${entry.transaction_date}T12:00:00-03:00`))}</span></span>
                    <span data-financial-value className={`text-sm font-extrabold ${entry.kind === "income" ? "text-positive" : ""}`}>{entry.kind === "income" ? "+ " : "- "}{value(entry.amount)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="rounded-[18px] bg-surface px-4 py-5 text-sm text-muted-foreground">Nenhum lançamento ligado a esta conta.</p>}
          </section>
        </>
      ) : <p className="mt-6 rounded-[22px] bg-surface p-5 text-sm text-muted-foreground">Nenhuma conta ativa. Toque em + para cadastrar.</p>}

      {inactive.length ? (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-extrabold text-muted-foreground">Contas inativas</h2>
          {inactive.map((account) => (
            <div key={account.id} className="mb-2 rounded-[18px] bg-surface px-4 py-3">
              <p className="text-sm font-bold">{account.bank_name}, {account.nickname}</p>
              <AccountStatusForm account={account} />
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
