"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Pencil, SlidersHorizontal, Trash2 } from "lucide-react";

import { transactionCreateSchema, transactionUpdateSchema } from "@/lib/validation/transaction";
import { createTransactionAction, deleteTransactionAction, updateTransactionAction, type TransactionActionState } from "./actions";

type TransactionKind = "income" | "expense";
type Category = { id: string; name: string; kind: TransactionKind; color: string };
type Account = { id: string; nickname: string; bank_name: string; is_active?: boolean };
type HouseholdMember = { id: string; display_name: string };
type Transaction = {
  id: string;
  kind: TransactionKind;
  amount: number | string;
  transaction_date: string;
  description: string;
  category_id: string;
  account_id: string | null;
  responsible_member_id: string | null;
  updated_at?: string;
};

const initialState: TransactionActionState = {};

export function TransactionManager({
  transactions,
  categories,
  accounts,
  members,
  today,
}: {
  transactions: Transaction[];
  categories: Category[];
  accounts: Account[];
  members: HouseholdMember[];
  today: string;
}) {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const memberById = new Map(members.map((member) => [member.id, member]));
  const [monthFilter, setMonthFilter] = useState(today.slice(0, 7));
  const [categoryFilter, setCategoryFilter] = useState("");
  const [responsibleFilter, setResponsibleFilter] = useState("");
  const [accountFilter, setAccountFilter] = useState("");
  const filteredTransactions = transactions.filter((transaction) =>
    (!monthFilter || transaction.transaction_date.startsWith(monthFilter)) &&
    (!categoryFilter || transaction.category_id === categoryFilter) &&
    (!responsibleFilter || (responsibleFilter === "casal" ? transaction.responsible_member_id === null : transaction.responsible_member_id === responsibleFilter)) &&
    (!accountFilter || (accountFilter === "sem-conta" ? transaction.account_id === null : transaction.account_id === accountFilter)),
  );

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] [&_label]:min-w-0 [&_input]:min-w-0 [&_select]:min-w-0">
      <CreateTransactionForm categories={categories} accounts={accounts} members={members} today={today} />
      <section id="historico" className="scroll-mt-5 target:min-h-[calc(100dvh-9rem)]" tabIndex={-1}>
        <h2 className="text-xl font-semibold tracking-tight">Histórico</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3">
          <span aria-live="polite" className="text-sm text-[#476460]">
            {filteredTransactions.length} de {transactions.length} registros
          </span>
          <button type="button" className="min-h-11 text-sm font-semibold text-[#006554] hover:underline disabled:hidden"
            disabled={!monthFilter && !categoryFilter && !responsibleFilter && !accountFilter}
            onClick={() => {
              setMonthFilter("");
              setCategoryFilter("");
              setResponsibleFilter("");
              setAccountFilter("");
            }}>
            Limpar filtros
          </button>
        </div>
        {transactions.length === 100 && <p className="mb-3 text-sm text-[#476460]">Os filtros consideram os 100 lançamentos mais recentes.</p>}
        <details className="border-y border-[#cbdcd8]">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-sm font-semibold hover:text-[#006554]">
            <SlidersHorizontal size={17} aria-hidden="true" /> Filtros
            <span className="ml-auto font-normal">
              {monthFilter ? monthFilter.split("-").reverse().join("/") : "Todos os meses"}
            </span>
          </summary>
          <div className="grid gap-3 pb-4 grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-[#476460]">Mês<input className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" onChange={(event) => setMonthFilter(event.target.value)} type="month" value={monthFilter} /></label>
          <label className="space-y-1 text-xs font-medium text-[#476460]">Categoria<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" onChange={(event) => setCategoryFilter(event.target.value)} value={categoryFilter}><option value="">Todas</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className="space-y-1 text-xs font-medium text-[#476460]">Responsável<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" onChange={(event) => setResponsibleFilter(event.target.value)} value={responsibleFilter}><option value="">Todos</option><option value="casal">Casal</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
          <label className="space-y-1 text-xs font-medium text-[#476460]">Conta<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" onChange={(event) => setAccountFilter(event.target.value)} value={accountFilter}><option value="">Todas</option><option value="sem-conta">Sem conta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.nickname}</option>)}</select></label>
        </div>
        </details>
        {filteredTransactions.length ? (
          <div className="divide-y divide-[#d8e4e1]">
            {filteredTransactions.map((transaction) => {
              const category = categoryById.get(transaction.category_id);
              const account = transaction.account_id ? accountById.get(transaction.account_id) : null;
              const responsible = transaction.responsible_member_id ? memberById.get(transaction.responsible_member_id)?.display_name ?? "Membro" : "Casal";
              const isIncome = transaction.kind === "income";
              return (
                <article className="py-4" key={`${transaction.id}-${transaction.updated_at ?? ""}`}>
                  <div className="flex items-start gap-2 sm:gap-3">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-xl ${isIncome ? "bg-[#d9f3eb] text-[#006554]" : "bg-[#ffebe4] text-[#a43f26]"}`}>{isIncome ? <ArrowDownLeft aria-hidden="true" size={18} /> : <ArrowUpRight aria-hidden="true" size={18} />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{transaction.description}</p>
                    <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-[#476460]">
                      <span>{formatTransactionDate(transaction.transaction_date)}</span><span>·</span><span>{category?.name ?? "Categoria"}</span><span>·</span><span>{responsible}</span>
                      {account ? <><span>·</span><span>{account.nickname}</span></> : null}
                    </div>
                  </div>
                  <p className={`max-w-[45%] text-right font-semibold ${isIncome ? "text-[#006554]" : "text-[#a43f26]"}`}>{isIncome ? "+" : "−"}{formatCurrency(transaction.amount)}</p>
                  </div>
                  <div className="mt-1 grid grid-cols-[1fr_auto] items-start gap-x-2 has-[details[open]]:grid-cols-1">
                    <details className="min-w-0">
                      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-[#476460] hover:text-foreground"><Pencil aria-hidden="true" size={16} /> Editar</summary>
                      <EditTransactionForm transaction={transaction} categories={categories} accounts={accounts} members={members} />
                    </details>
                    <DeleteTransactionForm transactionId={transaction.id} />
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-[#cbd5c5] bg-white/55 px-6 py-10 text-center">
            <p className="font-medium">{transactions.length ? "Nenhum resultado com esses filtros" : "Ainda não há lançamentos"}</p>
            <p className="mt-2 text-sm text-[#476460]">{transactions.length ? "Limpe os filtros para ver os registros recentes." : "O primeiro registro aparecerá aqui depois de salvar."}</p>
          </div>
        )}
      </section>
    </div>
  );
}

function CreateTransactionForm({
  categories,
  accounts,
  members,
  today,
}: {
  categories: Category[];
  accounts: Account[];
  members: HouseholdMember[];
  today: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState<TransactionKind>("expense");
  const [categoryId, setCategoryId] = useState(categories.find((category) => category.kind === "expense")?.id ?? "");
  const [clientError, setClientError] = useState("");
  const [state, action, pending] = useActionState(createTransactionAction, initialState);
  const availableCategories = categories.filter((category) => category.kind === kind);

  useEffect(() => {
    if (!state.success) return;
    formRef.current?.reset();
    router.refresh();
  }, [router, state]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const parsed = transactionCreateSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira os dados do lançamento.");
    } else {
      setClientError("");
    }
  }

  return (
    <section id="novo" tabIndex={-1} className="scroll-mt-5 overflow-hidden rounded-3xl border border-[#d8e4e1] bg-white">
      <form action={action} className="grid gap-3 p-4 sm:grid-cols-2" onSubmit={validate} ref={formRef}>
        <div className="-mx-4 -mt-4 bg-[#063e3b] p-4 text-white sm:col-span-2">
          <h2 className="text-lg font-semibold">Novo lançamento</h2>
          <fieldset className="my-3 flex rounded-xl bg-[#174f4c] p-1">
            <legend className="sr-only">Tipo de lançamento</legend>
            {(["expense", "income"] as const).map((option) => (
              <label key={option} className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg text-sm font-semibold hover:bg-white/10 has-checked:bg-white has-checked:text-[#063e3b] has-focus-visible:outline-2 has-focus-visible:outline-[#8bf0ca]">
                <input className="sr-only" type="radio" name="kind" value={option} checked={kind === option}
                  onChange={() => {
                    setKind(option);
                    setCategoryId(categories.find((category) => category.kind === option)?.id ?? "");
                  }} />
                {option === "expense" ? "Despesa" : "Receita"}
              </label>
            ))}
          </fieldset>
          <label className="block text-sm text-[#c7e6dc]">Valor em reais
            <span className="mt-1 flex items-center gap-2 text-3xl font-semibold text-white">
              <span className="shrink-0 whitespace-nowrap">R$</span>
              <input autoComplete="off" className="h-12 w-full border-b border-[#8bf0ca] bg-transparent placeholder:text-[#c7e6dc]" inputMode="decimal" name="amount" placeholder="0,00" required />
            </span>
          </label>
        </div>
        <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Descrição<input className="h-11 w-full rounded-xl border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835] placeholder:text-[#526b68]" maxLength={160} name="description" placeholder="Compra no mercado…" required /></label>
        <label className="space-y-1.5 text-sm font-medium">Data<input className="h-11 w-full rounded-xl border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" defaultValue={today} name="transactionDate" required type="date" /></label>
        <label className="space-y-1.5 text-sm font-medium">Categoria<select className="h-11 w-full rounded-xl border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" name="categoryId" onChange={(event) => setCategoryId(event.target.value)} required value={categoryId}><option disabled value="">Selecione</option>{availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="space-y-1.5 text-sm font-medium">Conta<select className="h-11 w-full rounded-xl border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" defaultValue="" name="accountId"><option value="">Sem vínculo com conta</option>{accounts.filter((account) => account.is_active !== false).map((account) => <option key={account.id} value={account.id}>{account.nickname} · {account.bank_name}</option>)}</select></label>
        <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Responsável<select className="h-11 w-full rounded-xl border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" defaultValue="" name="responsibleMemberId"><option value="">Casal</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
        {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
        {state.success && !clientError && !pending && <p role="status" className="text-sm text-[#006554] sm:col-span-2">Lançamento salvo.</p>}
        <button className="h-11 rounded-xl bg-[#006554] hover:bg-[#064e46] px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60 sm:col-span-2" disabled={pending || !availableCategories.length} type="submit">{pending ? "Salvando…" : "Salvar lançamento"}</button>
        {!availableCategories.length ? <p className="text-sm text-[#476460] sm:col-span-2"><Link href="/categories" className="font-semibold underline hover:text-[#006554]">Cadastre uma categoria</Link> de {kind === "expense" ? "despesa" : "receita"} para salvar.</p> : null}
      </form>
    </section>
  );
}

function EditTransactionForm({ transaction, categories, accounts, members }: { transaction: Transaction; categories: Category[]; accounts: Account[]; members: HouseholdMember[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<TransactionKind>(transaction.kind);
  const [categoryId, setCategoryId] = useState(transaction.category_id);
  const [clientError, setClientError] = useState("");
  const [state, action, pending] = useActionState(updateTransactionAction, initialState);
  const availableCategories = categories.filter((category) => category.kind === kind);

  useEffect(() => { if (state.success) router.refresh(); }, [router, state]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const parsed = transactionUpdateSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira os dados do lançamento.");
    } else setClientError("");
  }

  return <form action={action} className="mt-4 grid gap-3 rounded-xl bg-[#e6efed] p-4 sm:grid-cols-2" onSubmit={validate}>
    <input name="transactionId" type="hidden" value={transaction.id} />
    <label className="space-y-1 text-sm font-medium">Tipo<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" name="kind" onChange={(event) => { const next = event.target.value as TransactionKind; setKind(next); setCategoryId(categories.find((category) => category.kind === next)?.id ?? ""); }} value={kind}><option value="expense">Despesa</option><option value="income">Receita</option></select></label>
    <label className="space-y-1 text-sm font-medium">Valor<input className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" defaultValue={String(transaction.amount).replace(".", ",")} inputMode="decimal" name="amount" required /></label>
    <label className="space-y-1 text-sm font-medium">Descrição<input className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" defaultValue={transaction.description} maxLength={160} name="description" required /></label>
    <label className="space-y-1 text-sm font-medium">Data<input className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" defaultValue={transaction.transaction_date} name="transactionDate" required type="date" /></label>
    <label className="space-y-1 text-sm font-medium">Categoria<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" name="categoryId" onChange={(event) => setCategoryId(event.target.value)} required value={categoryId}><option disabled value="">Selecione</option>{availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
    <label className="space-y-1 text-sm font-medium">Conta<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" defaultValue={transaction.account_id ?? ""} name="accountId"><option value="">Sem vínculo com conta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.nickname} · {account.bank_name}{account.is_active === false ? " (inativa)" : ""}</option>)}</select></label>
    <label className="space-y-1 text-sm font-medium sm:col-span-2">Responsável<select className="h-11 w-full rounded-lg border border-[#819d98] bg-white px-3 text-base font-normal text-[#103835]" defaultValue={transaction.responsible_member_id ?? ""} name="responsibleMemberId"><option value="">Casal</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
    {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
    <button className="h-11 rounded-lg bg-[#006554] hover:bg-[#064e46] px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:col-span-2" disabled={pending || !availableCategories.length} type="submit">{pending ? "Salvando…" : "Salvar alterações"}</button>
  </form>;
}

function DeleteTransactionForm({ transactionId }: { transactionId: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(deleteTransactionAction, initialState);
  useEffect(() => { if (state.success) router.refresh(); }, [router, state]);

  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Excluir este lançamento? Essa ação não pode ser desfeita.")) event.preventDefault();
  }

  return <form action={action} onSubmit={confirmDelete}>
    <input name="transactionId" type="hidden" value={transactionId} />
    <button aria-label="Excluir lançamento" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#a43f26] hover:opacity-80 disabled:opacity-50" disabled={pending} type="submit"><Trash2 aria-hidden="true" size={16} /> {pending ? "Excluindo…" : "Excluir"}</button>
    {state.error ? <p aria-live="polite" className="mt-2 text-xs text-destructive">{state.error}</p> : null}
  </form>;
}

function formatCurrency(value: number | string) {
  const raw = typeof value === "number" ? value.toFixed(2) : value;
  const negative = raw.startsWith("-");
  const [whole, fraction = ""] = raw.replace(/^-/, "").split(".");
  const formattedWhole = new Intl.NumberFormat("pt-BR").format(BigInt(whole || "0"));
  return `${negative ? "−" : ""}R$ ${formattedWhole},${fraction.padEnd(2, "0").slice(0, 2)}`;
}

function formatTransactionDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(`${value}T00:00:00`));
}
