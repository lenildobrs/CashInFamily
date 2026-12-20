"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Delete, Pencil, SlidersHorizontal, Trash2 } from "lucide-react";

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
                  <p data-financial-value className={`max-w-[45%] text-right font-semibold ${isIncome ? "text-[#006554]" : "text-[#a43f26]"}`}>{isIncome ? "+" : "−"}{formatCurrency(transaction.amount)}</p>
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
  const [amount, setAmount] = useState("");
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
    <section id="novo" tabIndex={-1} className="scroll-mt-5 rounded-[1.7rem] bg-[#e1e7de]">
      <form action={action} className="grid gap-3 p-3" onSubmit={validate} ref={formRef}>
        <div className="rounded-[1.45rem] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <fieldset className="flex gap-1 rounded-full bg-[#eef1eb] p-1">
              <legend className="sr-only">Tipo de lançamento</legend>
              {(["expense", "income"] as const).map((option) => (
                <label key={option} className="flex min-h-9 cursor-pointer items-center rounded-full px-3 text-xs font-semibold text-[#68746b] has-checked:bg-[#c9ef61] has-checked:text-[#17251d]">
                  <input className="sr-only" type="radio" name="kind" value={option} checked={kind === option} onChange={() => { setKind(option); setCategoryId(categories.find((category) => category.kind === option)?.id ?? ""); }} />
                  {option === "expense" ? "Despesa" : "Receita"}
                </label>
              ))}
            </fieldset>
            <span className="text-xs font-medium text-[#68746b]">Valor</span>
          </div>
          <label className="mt-3 flex items-center gap-3 text-3xl font-semibold">
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#10251c] text-sm text-[#c9ef61]">R$</span>
            <input autoComplete="off" aria-label="Valor em reais" className="h-12 w-full min-w-0 bg-transparent text-3xl font-semibold tracking-tight placeholder:text-[#bdc5bb]" inputMode="decimal" name="amount" placeholder="0,00" required value={amount} onChange={(event) => setAmount(event.target.value)} />
          </label>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {availableCategories.map((category) => <button key={category.id} aria-pressed={categoryId === category.id} className="min-h-9 shrink-0 rounded-full bg-[#eef1eb] px-3 text-xs font-semibold aria-pressed:bg-[#c9ef61]" onClick={() => setCategoryId(category.id)} type="button">{category.name}</button>)}
            <input name="categoryId" type="hidden" value={categoryId} />
          </div>
        </div>
        <div className="rounded-[1.45rem] bg-white px-4 py-2">
          <label className="flex min-h-12 items-center justify-between gap-3 border-b border-[#e8ebe5] text-xs text-[#758076]">Descrição<input className="min-w-0 flex-1 bg-transparent py-2 text-right text-sm font-semibold text-[#17251d] placeholder:text-[#a1aaa1]" maxLength={160} name="description" placeholder="Ex.: Compra no mercado" required /></label>
          <label className="flex min-h-12 items-center justify-between gap-3 border-b border-[#e8ebe5] text-xs text-[#758076]">Data<input className="min-w-0 bg-transparent py-2 text-right text-sm font-semibold text-[#17251d]" defaultValue={today} name="transactionDate" required type="date" /></label>
          <label className="flex min-h-12 items-center justify-between gap-3 border-b border-[#e8ebe5] text-xs text-[#758076]">Conta<select className="min-w-0 max-w-[65%] bg-transparent py-2 text-right text-sm font-semibold text-[#17251d]" defaultValue="" name="accountId"><option value="">Sem vínculo com conta</option>{accounts.filter((account) => account.is_active !== false).map((account) => <option key={account.id} value={account.id}>{account.nickname} · {account.bank_name}</option>)}</select></label>
          <label className="flex min-h-12 items-center justify-between gap-3 text-xs text-[#758076]">Responsável<select className="min-w-0 max-w-[65%] bg-transparent py-2 text-right text-sm font-semibold text-[#17251d]" defaultValue="" name="responsibleMemberId"><option value="">Casal</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
        </div>
        <div aria-label="Teclado numérico" className="grid grid-cols-3 gap-2 rounded-[1.4rem] bg-white p-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "delete"].map((key) => <button key={key} aria-label={key === "delete" ? "Apagar último dígito" : key} className="grid h-12 place-items-center rounded-xl bg-[#f0f2ed] text-lg font-semibold active:bg-[#dce3d9]" onClick={() => setAmount((current) => key === "delete" ? current.slice(0, -1) : key === "," ? current.includes(",") ? current : `${current},` : `${current}${key}`)} type="button">{key === "delete" ? <Delete aria-hidden="true" size={19} /> : key}</button>)}
        </div>
        {clientError || state.error ? <p aria-live="polite" className="px-1 text-sm text-[#a43f26]">{clientError || state.error}</p> : null}
        {state.success && !clientError && !pending && <p role="status" className="px-1 text-sm font-medium text-[#28683e]">Lançamento salvo.</p>}
        <button className="h-12 rounded-full bg-[#10251c] px-4 text-sm font-bold text-white transition hover:bg-[#193729] disabled:opacity-60" disabled={pending || !availableCategories.length} type="submit">{pending ? "Salvando…" : "Salvar lançamento"}</button>
        {!availableCategories.length ? <p className="px-1 text-sm text-[#526054]"><Link href="/categories" className="font-semibold underline">Cadastre uma categoria</Link> de {kind === "expense" ? "despesa" : "receita"} para salvar.</p> : null}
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
