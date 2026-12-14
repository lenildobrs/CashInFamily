"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Trash2 } from "lucide-react";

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
    <div className="mt-8 space-y-9">
      <CreateTransactionForm categories={categories} accounts={accounts} members={members} today={today} />
      <section>
        <div className="flex items-end justify-between gap-3">
          <div><p className="text-sm font-medium text-[#71856e]">Histórico</p><h2 className="mt-1 text-xl font-semibold">Lançamentos recentes</h2></div>
          <span className="text-xs text-muted-foreground">{filteredTransactions.length} de {transactions.length}</span>
        </div>
        <div className="mt-4 grid gap-3 rounded-2xl border border-border/80 bg-white/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs font-medium text-muted-foreground">Mês<input className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm font-normal text-foreground" onChange={(event) => setMonthFilter(event.target.value)} type="month" value={monthFilter} /></label>
          <label className="space-y-1 text-xs font-medium text-muted-foreground">Categoria<select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm font-normal text-foreground" onChange={(event) => setCategoryFilter(event.target.value)} value={categoryFilter}><option value="">Todas</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className="space-y-1 text-xs font-medium text-muted-foreground">Responsável<select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm font-normal text-foreground" onChange={(event) => setResponsibleFilter(event.target.value)} value={responsibleFilter}><option value="">Todos</option><option value="casal">Casal</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
          <label className="space-y-1 text-xs font-medium text-muted-foreground">Conta<select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm font-normal text-foreground" onChange={(event) => setAccountFilter(event.target.value)} value={accountFilter}><option value="">Todas</option><option value="sem-conta">Sem conta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.nickname}</option>)}</select></label>
        </div>
        {filteredTransactions.length ? (
          <div className="mt-4 space-y-3">
            {filteredTransactions.map((transaction) => {
              const category = categoryById.get(transaction.category_id);
              const account = transaction.account_id ? accountById.get(transaction.account_id) : null;
              const responsible = transaction.responsible_member_id ? memberById.get(transaction.responsible_member_id)?.display_name ?? "Membro" : "Casal";
              const isIncome = transaction.kind === "income";
              return (
                <article className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-white/80 p-4" key={`${transaction.id}-${transaction.updated_at ?? ""}`}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${isIncome ? "bg-[#e4eee5] text-[#58785b]" : "bg-[#f7e9e5] text-[#b87568]"}`}>{isIncome ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{transaction.description}</p>
                    <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                      <span>{formatTransactionDate(transaction.transaction_date)}</span><span>·</span><span>{category?.name ?? "Categoria"}</span><span>·</span><span>{responsible}</span>
                      {account ? <><span>·</span><span>{account.nickname}</span></> : null}
                    </div>
                  </div>
                  <p className={`shrink-0 font-semibold ${isIncome ? "text-[#526b55]" : "text-[#a8665d]"}`}>{isIncome ? "+" : "−"}{formatCurrency(transaction.amount)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 border-t border-border/70 pt-3">
                    <details className="group flex-1">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><Pencil size={14} /> Editar lançamento</summary>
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
            <p className="font-medium">Ainda não há lançamentos</p>
            <p className="mt-2 text-sm text-muted-foreground">O primeiro registro aparecerá aqui depois de salvar.</p>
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
    <section className="rounded-2xl border border-border bg-white/85 p-5 shadow-[0_3px_16px_rgba(51,65,48,0.035)] sm:p-6">
      <div className="flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-xl bg-[#e9eee5] text-[#657b61]"><Plus size={18} /></span><h2 className="text-base font-semibold">Novo lançamento</h2></div>
      <form action={action} className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={validate} ref={formRef}>
        <label className="space-y-1.5 text-sm font-medium">Tipo<select className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal" name="kind" onChange={(event) => { const nextKind = event.target.value as TransactionKind; setKind(nextKind); setCategoryId(categories.find((category) => category.kind === nextKind)?.id ?? ""); }} value={kind}><option value="expense">Despesa</option><option value="income">Receita</option></select></label>
        <label className="space-y-1.5 text-sm font-medium">Valor<input autoComplete="off" className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal" inputMode="decimal" name="amount" placeholder="0,00" required /></label>
        <label className="space-y-1.5 text-sm font-medium">Descrição<input className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal" maxLength={160} name="description" placeholder="Ex.: Compra no mercado" required /></label>
        <label className="space-y-1.5 text-sm font-medium">Data<input className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal" defaultValue={today} name="transactionDate" required type="date" /></label>
        <label className="space-y-1.5 text-sm font-medium">Categoria<select className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal" name="categoryId" onChange={(event) => setCategoryId(event.target.value)} required value={categoryId}><option disabled value="">Selecione</option>{availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="space-y-1.5 text-sm font-medium">Conta<select className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal" defaultValue="" name="accountId"><option value="">Sem vínculo com conta</option>{accounts.filter((account) => account.is_active !== false).map((account) => <option key={account.id} value={account.id}>{account.nickname} · {account.bank_name}</option>)}</select></label>
        <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Responsável<select className="h-11 w-full rounded-xl border border-border bg-white px-3 font-normal sm:max-w-[calc(50%-0.5rem)]" defaultValue="" name="responsibleMemberId"><option value="">Casal</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
        {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
        <button className="h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60 sm:col-span-2" disabled={pending || categories.length === 0} type="submit">{pending ? "Salvando…" : "Salvar lançamento"}</button>
        {!categories.length ? <p className="text-xs text-muted-foreground sm:col-span-2">Cadastre ou carregue as categorias da casa antes de criar lançamentos.</p> : null}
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

  return <form action={action} className="mt-4 grid gap-3 rounded-xl bg-[#f8f9f6] p-4 sm:grid-cols-2" onSubmit={validate}>
    <input name="transactionId" type="hidden" value={transaction.id} />
    <label className="space-y-1 text-sm font-medium">Tipo<select className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" name="kind" onChange={(event) => { const next = event.target.value as TransactionKind; setKind(next); setCategoryId(categories.find((category) => category.kind === next)?.id ?? ""); }} value={kind}><option value="expense">Despesa</option><option value="income">Receita</option></select></label>
    <label className="space-y-1 text-sm font-medium">Valor<input className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" defaultValue={String(transaction.amount).replace(".", ",")} inputMode="decimal" name="amount" required /></label>
    <label className="space-y-1 text-sm font-medium">Descrição<input className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" defaultValue={transaction.description} maxLength={160} name="description" required /></label>
    <label className="space-y-1 text-sm font-medium">Data<input className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" defaultValue={transaction.transaction_date} name="transactionDate" required type="date" /></label>
    <label className="space-y-1 text-sm font-medium">Categoria<select className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" name="categoryId" onChange={(event) => setCategoryId(event.target.value)} required value={categoryId}><option disabled value="">Selecione</option>{availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
    <label className="space-y-1 text-sm font-medium">Conta<select className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" defaultValue={transaction.account_id ?? ""} name="accountId"><option value="">Sem vínculo com conta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.nickname} · {account.bank_name}{account.is_active === false ? " (inativa)" : ""}</option>)}</select></label>
    <label className="space-y-1 text-sm font-medium sm:col-span-2">Responsável<select className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal sm:max-w-[calc(50%-0.375rem)]" defaultValue={transaction.responsible_member_id ?? ""} name="responsibleMemberId"><option value="">Casal</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
    {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
    <button className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:col-span-2" disabled={pending || !availableCategories.length} type="submit">{pending ? "Salvando…" : "Salvar alterações"}</button>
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
    <button aria-label="Excluir lançamento" className="inline-flex items-center gap-2 text-sm font-medium text-destructive hover:opacity-80 disabled:opacity-50" disabled={pending} type="submit"><Trash2 size={14} /> {pending ? "Excluindo…" : "Excluir"}</button>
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
