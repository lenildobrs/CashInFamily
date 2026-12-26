"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Landmark, Plus, RefreshCw } from "lucide-react";

import {
  accountBalanceSchema,
  accountCreateSchema,
  accountStatusSchema,
  accountTypes,
  accountUpdateSchema,
} from "@/lib/validation/account";
import {
  saveAccountAction,
  setAccountActiveAction,
  updateAccountBalanceAction,
  type AccountActionState,
} from "./actions";

type AccountType = (typeof accountTypes)[number];
export type Account = {
  id: string;
  owner_member_id: string;
  bank_name: string;
  type: AccountType;
  nickname: string;
  current_balance: number | string;
  balance_updated_at: string;
  is_active: boolean;
};
export type HouseholdMember = { id: string; display_name: string };

const initialState: AccountActionState = {};
export const accountTypeLabels: Record<AccountType, string> = {
  checking: "Conta corrente",
  savings: "Poupança",
  payment: "Conta de pagamento",
  investment: "Investimento",
};

export function AccountManager({ accounts, members, nowMs }: { accounts: Account[]; members: HouseholdMember[]; nowMs: number }) {
  const activeAccounts = accounts.filter((account) => account.is_active);
  const inactiveAccounts = accounts.filter((account) => !account.is_active);

  return (
    <div className="mt-8 space-y-8">
      <CreateAccountForm members={members} />
      {accounts.length === 0 ? (
        <section className="rounded-[2rem] border border-dashed border-ink/30 px-6 py-12 text-center">
          <Landmark className="mx-auto text-ink" size={24} />
          <h2 className="mt-4 text-lg font-semibold">Nenhuma conta cadastrada</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">Cadastre as contas da família para acompanhar onde o dinheiro está guardado.</p>
        </section>
      ) : null}
      {activeAccounts.length > 0 ? (
        <section>
          <h2 className="font-display text-3xl leading-none">Contas ativas <span className="text-sm font-normal text-muted-foreground">({activeAccounts.length})</span></h2>
          <div className="mt-3 grid gap-4 lg:grid-cols-2">{activeAccounts.map((account) => <AccountCard account={account} key={account.id} members={members} nowMs={nowMs} />)}</div>
        </section>
      ) : null}
      {inactiveAccounts.length > 0 ? (
        <section>
          <h2 className="font-display text-3xl leading-none text-muted-foreground">Contas inativas <span className="text-sm font-normal">({inactiveAccounts.length})</span></h2>
          <div className="mt-3 grid gap-4 lg:grid-cols-2">{inactiveAccounts.map((account) => <AccountCard account={account} key={account.id} members={members} nowMs={nowMs} />)}</div>
        </section>
      ) : null}
    </div>
  );
}

export function CreateAccountForm({ members }: { members: HouseholdMember[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [clientError, setClientError] = useState("");
  const [state, action, pending] = useActionState(saveAccountAction, initialState);

  useEffect(() => {
    if (!state.success) return;
    formRef.current?.reset();
    router.refresh();
  }, [router, state]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const parsed = accountCreateSchema.safeParse({
      ownerMemberId: formData.get("ownerMemberId"),
      bankName: formData.get("bankName"),
      type: formData.get("type"),
      nickname: formData.get("nickname"),
      currentBalance: formData.get("currentBalance"),
    });
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira os dados da conta.");
    } else {
      setClientError("");
    }
  }

  return (
    <section className="rounded-[2rem] bg-surface p-5">
      <div className="flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-xl bg-ink text-lime"><Plus size={18} /></span><h2 className="text-base font-semibold">Cadastrar conta</h2></div>
      <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={validate} ref={formRef}>
        <label className="space-y-1.5 text-sm font-medium">Banco ou instituição<input autoComplete="organization" className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" maxLength={80} name="bankName" placeholder="Ex.: Banco do Brasil" required /></label>
        <label className="space-y-1.5 text-sm font-medium">Apelido da conta<input className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" maxLength={60} name="nickname" placeholder="Ex.: Reserva" required /></label>
        <label className="space-y-1.5 text-sm font-medium">Titular<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue="" name="ownerMemberId" required><option disabled value="">Selecione</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
        <label className="space-y-1.5 text-sm font-medium">Tipo<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue="checking" name="type">{accountTypes.map((type) => <option key={type} value={type}>{accountTypeLabels[type]}</option>)}</select></label>
        <label className="space-y-1.5 text-sm font-medium">Saldo atual<input autoComplete="off" className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" inputMode="decimal" name="currentBalance" placeholder="0,00" defaultValue="0,00" required /></label>
        <p className="self-end pb-2 text-xs leading-5 text-muted-foreground">Use vírgula para os centavos e não digite separador de milhar.</p>
        {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
        <button className="h-12 rounded-full bg-primary px-6 text-sm font-extrabold tracking-[0.04em] text-primary-foreground uppercase hover:bg-primary/85 disabled:opacity-60 sm:col-span-2" disabled={pending} type="submit">{pending ? "Salvando…" : "Adicionar conta"}</button>
      </form>
    </section>
  );
}

function AccountCard({ account, members, nowMs }: { account: Account; members: HouseholdMember[]; nowMs: number }) {
  const staleDays = Math.floor((nowMs - new Date(account.balance_updated_at).getTime()) / 86400000);
  const holder = members.find((member) => member.id === account.owner_member_id)?.display_name ?? "Membro da casa";

  return (
    <article className={`rounded-[2rem] bg-surface p-5 ${account.is_active ? "" : "opacity-75"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-ink"><Landmark size={20} /></span>
          <div className="min-w-0"><h3 className="truncate font-semibold">{account.nickname}</h3><p className="truncate text-sm text-muted-foreground">{account.bank_name}</p></div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${account.is_active ? "bg-surface text-ink" : "bg-muted text-muted-foreground"}`}>{account.is_active ? "Ativa" : "Inativa"}</span>
      </div>
      {account.is_active && staleDays >= 30 ? <p className="mt-4 rounded-xl bg-amber-200 px-3 py-2 text-xs font-bold text-ink">Sem atualizar há {staleDays} dias</p> : null}
      <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div><p className="text-xs text-muted-foreground">Tipo</p><p className="mt-1 font-medium">{accountTypeLabels[account.type]}</p></div>
        <div><p className="text-xs text-muted-foreground">Titular</p><p className="mt-1 font-medium">{holder}</p></div>
      </div>
      <div className="mt-5 rounded-2xl bg-lime p-4 text-ink">
        <p className="text-xs">Saldo atual</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight">{formatCurrency(account.current_balance)}</p>
        <p className="mt-1 text-xs">Atualizado em {new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(account.balance_updated_at))}</p>
      </div>
      <UpdateBalanceForm account={account} />
      <details className="mt-4 border-t border-border pt-3">
        <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">Editar dados da conta</summary>
        <EditAccountForm account={account} members={members} />
      </details>
      <AccountStatusForm account={account} />
    </article>
  );
}

export function UpdateBalanceForm({ account, idPrefix = "balance" }: { account: Account; idPrefix?: string }) {
  const router = useRouter();
  const [clientError, setClientError] = useState("");
  const [state, action, pending] = useActionState(updateAccountBalanceAction, initialState);

  useEffect(() => {
    if (state.success) router.refresh();
  }, [router, state]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const parsed = accountBalanceSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira o saldo informado.");
    } else {
      setClientError("");
    }
  }

  return (
    <form action={action} className="mt-4" onSubmit={validate}>
      <input name="accountId" type="hidden" value={account.id} />
      <div className="flex gap-2">
        <label className="sr-only" htmlFor={`${idPrefix}-${account.id}`}>Novo saldo</label>
        <input className="h-12 min-w-0 flex-1 rounded-2xl border-[1.5px] border-ink bg-white px-4 text-sm" defaultValue={String(account.current_balance).replace(".", ",")} id={`${idPrefix}-${account.id}`} inputMode="decimal" name="currentBalance" required />
        <button className="inline-flex h-12 items-center gap-2 rounded-full border-[1.5px] border-ink bg-transparent px-4 text-sm font-bold hover:bg-ink/5 disabled:opacity-60" disabled={pending} type="submit"><RefreshCw size={15} />{pending ? "Atualizando…" : "Atualizar saldo"}</button>
      </div>
      {clientError || state.error ? <p aria-live="polite" className="mt-2 text-xs text-destructive">{clientError || state.error}</p> : null}
    </form>
  );
}

export function EditAccountForm({ account, members }: { account: Account; members: HouseholdMember[] }) {
  const router = useRouter();
  const [clientError, setClientError] = useState("");
  const [state, action, pending] = useActionState(saveAccountAction, initialState);

  useEffect(() => {
    if (state.success) router.refresh();
  }, [router, state]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const parsed = accountUpdateSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira os dados da conta.");
    } else {
      setClientError("");
    }
  }

  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={validate}>
      <input name="accountId" type="hidden" value={account.id} />
      <label className="space-y-1.5 text-sm font-medium">Banco<input className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue={account.bank_name} maxLength={80} name="bankName" required /></label>
      <label className="space-y-1.5 text-sm font-medium">Apelido<input className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue={account.nickname} maxLength={60} name="nickname" required /></label>
      <label className="space-y-1.5 text-sm font-medium">Titular<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue={account.owner_member_id} name="ownerMemberId">{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
      <label className="space-y-1.5 text-sm font-medium">Tipo<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue={account.type} name="type">{accountTypes.map((type) => <option key={type} value={type}>{accountTypeLabels[type]}</option>)}</select></label>
      {clientError || state.error ? <p aria-live="polite" className="text-xs text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
      <button className="h-12 rounded-full bg-primary px-6 text-sm font-extrabold tracking-[0.04em] text-primary-foreground uppercase hover:bg-primary/85 disabled:opacity-60 sm:col-span-2" disabled={pending} type="submit">{pending ? "Salvando…" : "Salvar dados"}</button>
    </form>
  );
}

export function AccountStatusForm({ account }: { account: Account }) {
  const router = useRouter();
  const [clientError, setClientError] = useState("");
  const [state, action, pending] = useActionState(setAccountActiveAction, initialState);
  const nextStatus = account.is_active ? "false" : "true";

  useEffect(() => {
    if (state.success) router.refresh();
  }, [router, state]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const parsed = accountStatusSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      event.preventDefault();
      setClientError("Não foi possível validar o status da conta.");
    } else {
      setClientError("");
    }
  }

  return (
    <form action={action} className="mt-4 border-t border-border pt-3" onSubmit={validate}>
      <input name="accountId" type="hidden" value={account.id} />
      <input name="isActive" type="hidden" value={nextStatus} />
      <button className="text-sm text-muted-foreground underline-offset-4 hover:underline disabled:opacity-60" disabled={pending} type="submit">{pending ? "Atualizando…" : account.is_active ? "Desativar conta" : "Reativar conta"}</button>
      {clientError || state.error ? <p aria-live="polite" className="mt-2 text-xs text-destructive">{clientError || state.error}</p> : null}
    </form>
  );
}

export function formatCurrency(value: number | string) {
  const raw = typeof value === "number" ? value.toFixed(2) : value;
  const negative = raw.startsWith("-");
  const [whole, fraction = ""] = raw.replace(/^-/, "").split(".");
  const formattedWhole = new Intl.NumberFormat("pt-BR").format(BigInt(whole || "0"));
  const formattedFraction = fraction.padEnd(2, "0").slice(0, 2);
  return `${negative ? "−" : ""}R$ ${formattedWhole},${formattedFraction}`;
}
