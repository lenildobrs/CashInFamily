"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Landmark, Plus, RefreshCw } from "lucide-react";

import { formatCents, toCents } from "@/lib/account-money";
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
type Account = {
  id: string;
  owner_member_id: string;
  bank_name: string;
  type: AccountType;
  nickname: string;
  current_balance: number | string;
  balance_updated_at: string;
  is_active: boolean;
};
type HouseholdMember = { id: string; display_name: string };

const initialState: AccountActionState = {};
const accountTypeLabels: Record<AccountType, string> = {
  checking: "Conta corrente",
  savings: "Poupança",
  payment: "Conta de pagamento",
  investment: "Investimento",
};

export function AccountManager({ accounts, members }: { accounts: Account[]; members: HouseholdMember[] }) {
  const activeAccounts = accounts.filter((account) => account.is_active);
  const inactiveAccounts = accounts.filter((account) => !account.is_active);

  const total = activeAccounts.reduce((sum, account) => sum + toCents(account.current_balance), BigInt(0));

  return (
    <div className="space-y-6 [&_label]:min-w-0 [&_select]:min-w-0">
      {accounts.length > 0 && (
        <section className="rounded-3xl bg-[#063e3b] p-5 text-white sm:p-8">
          <div className="flex items-center justify-between gap-3 text-[#c7e6dc]">
            <h2>Saldo das contas ativas</h2>
            <Landmark aria-hidden="true" size={22} />
          </div>
          <p data-financial-value className="mt-2 text-[clamp(1.65rem,8vw,3.5rem)] font-semibold leading-tight tracking-tight">
            {activeAccounts.length ? formatCents(total) : "Nenhuma conta ativa"}
          </p>
          <details className="group mt-4 border-t border-white/25 pt-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-[#8bf0ca] hover:underline">
              <Plus size={18} aria-hidden="true" className="group-open:rotate-45" /> Nova conta
            </summary>
            <CreateAccountForm members={members} />
          </details>
        </section>
      )}
      {!accounts.length && <CreateAccountForm members={members} />}
      {activeAccounts.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Contas ativas ({activeAccounts.length})</h2>
          <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
            {activeAccounts.map((account) => <AccountCard account={account} key={account.id} members={members} />)}
          </div>
        </section>
      )}
      {inactiveAccounts.length > 0 && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-semibold text-[#476460] hover:text-[#006554]">
            Contas inativas ({inactiveAccounts.length})
            <ChevronDown size={18} aria-hidden="true" className="group-open:rotate-180" />
          </summary>
          <p className="text-sm text-[#476460]">Essas contas ficam fora do saldo total.</p>
          <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
            {inactiveAccounts.map((account) => <AccountCard account={account} key={account.id} members={members} />)}
          </div>
        </details>
      )}
    </div>
  );
}

function CreateAccountForm({ members }: { members: HouseholdMember[] }) {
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
    <section className="rounded-2xl border border-[#d8e4e1] bg-white p-4 text-[#103835]">
      <h2 className="text-lg font-semibold">Cadastrar conta</h2>
      <p className="mt-1 text-sm text-[#476460]">Não informe senhas bancárias ou dados de cartão.</p>
      <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={validate} ref={formRef}>
        <label className="space-y-1.5 text-sm font-medium">Banco ou instituição<input autoComplete="organization" className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" maxLength={80} name="bankName" placeholder="Banco do Brasil…" required /></label>
        <label className="space-y-1.5 text-sm font-medium">Apelido da conta<input className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" maxLength={60} name="nickname" placeholder="Reserva…" required /></label>
        <label className="space-y-1.5 text-sm font-medium">Titular<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" defaultValue="" name="ownerMemberId" required><option disabled value="">Selecione</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
        <label className="space-y-1.5 text-sm font-medium">Tipo<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" defaultValue="checking" name="type">{accountTypes.map((type) => <option key={type} value={type}>{accountTypeLabels[type]}</option>)}</select></label>
        <label className="space-y-1.5 text-sm font-medium">Saldo atual<input autoComplete="off" className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" inputMode="decimal" name="currentBalance" placeholder="0,00" defaultValue="0,00" required /></label>
        <p className="self-end pb-2 text-xs leading-5 text-[#476460]">Use vírgula para os centavos e não digite separador de milhar.</p>
        {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
        <button className="h-11 rounded-lg bg-[#006554] hover:bg-[#064e46] px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:col-span-2" disabled={pending} type="submit">{pending ? "Salvando…" : "Adicionar conta"}</button>
      </form>
    </section>
  );
}

function AccountCard({ account, members }: { account: Account; members: HouseholdMember[] }) {
  const holder = members.find((member) => member.id === account.owner_member_id)?.display_name ?? "Membro da casa";

  return (
    <article className="rounded-2xl border border-[#d8e4e1] bg-white px-4 pt-4 pb-2 sm:px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-lg font-semibold">{account.nickname}</h3>
        <p data-financial-value className={`text-xl font-bold tracking-tight ${toCents(account.current_balance) < 0 ? "text-[#a43f26]" : ""}`}>
          {formatCents(toCents(account.current_balance))}
        </p>
      </div>
      <p className="mt-1 text-sm text-[#476460]">{account.bank_name} · {accountTypeLabels[account.type]} · {holder}</p>
      <p className="mt-2 text-sm text-[#476460]">
        Saldo atualizado em <time dateTime={account.balance_updated_at}>
          {new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "America/Fortaleza" }).format(new Date(account.balance_updated_at))}
        </time>
      </p>
      <div className="mt-4 flex flex-wrap justify-between gap-x-3 border-t border-[#d8e4e1] has-[details[open]]:block">
        <details>
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-[#006554] hover:underline">
            <RefreshCw aria-hidden="true" size={16} /> Atualizar saldo
          </summary>
          <UpdateBalanceForm account={account} />
        </details>
        <details>
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-[#476460] hover:underline">
            Gerenciar <ChevronDown aria-hidden="true" size={16} />
          </summary>
          <EditAccountForm account={account} members={members} />
          <AccountStatusForm account={account} />
        </details>
      </div>
    </article>
  );
}

function UpdateBalanceForm({ account }: { account: Account }) {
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
      <div className="grid gap-2 pb-2">
        <label className="text-sm font-medium" htmlFor={`balance-${account.id}`}>Novo saldo</label>
        <input className="h-11 min-w-0 rounded-lg border border-[#819d98] bg-white px-3 text-base" defaultValue={String(account.current_balance).replace(".", ",")} id={`balance-${account.id}`} inputMode="decimal" name="currentBalance" required />
        <button className="inline-flex h-11 items-center justify-center rounded-lg bg-[#006554] px-3 text-sm font-semibold text-white hover:bg-[#064e46] disabled:opacity-60" disabled={pending} type="submit">{pending ? "Atualizando…" : "Salvar saldo"}</button>
      </div>
      {clientError || state.error ? <p aria-live="polite" className="mt-2 text-xs text-destructive">{clientError || state.error}</p> : null}
    </form>
  );
}

function EditAccountForm({ account, members }: { account: Account; members: HouseholdMember[] }) {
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
      <label className="space-y-1.5 text-sm font-medium">Banco<input className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" defaultValue={account.bank_name} maxLength={80} name="bankName" required /></label>
      <label className="space-y-1.5 text-sm font-medium">Apelido<input className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" defaultValue={account.nickname} maxLength={60} name="nickname" required /></label>
      <label className="space-y-1.5 text-sm font-medium">Titular<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" defaultValue={account.owner_member_id} name="ownerMemberId">{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
      <label className="space-y-1.5 text-sm font-medium">Tipo<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]" defaultValue={account.type} name="type">{accountTypes.map((type) => <option key={type} value={type}>{accountTypeLabels[type]}</option>)}</select></label>
      {clientError || state.error ? <p aria-live="polite" className="text-xs text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
      <button className="h-11 rounded-lg bg-[#006554] hover:bg-[#064e46] px-4 text-sm font-medium text-primary-foreground disabled:opacity-60 sm:col-span-2" disabled={pending} type="submit">{pending ? "Salvando…" : "Salvar dados"}</button>
    </form>
  );
}

function AccountStatusForm({ account }: { account: Account }) {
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
      <button className="min-h-11 text-sm text-[#476460] underline-offset-4 hover:underline disabled:opacity-60" disabled={pending} type="submit">{pending ? "Atualizando…" : account.is_active ? "Desativar conta" : "Reativar conta"}</button>
      {clientError || state.error ? <p aria-live="polite" className="mt-2 text-xs text-destructive">{clientError || state.error}</p> : null}
    </form>
  );
}
