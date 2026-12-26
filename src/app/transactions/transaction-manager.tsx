"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2 } from "lucide-react";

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
    <div className="space-y-8">
      <CreateTransactionForm categories={categories} accounts={accounts} members={members} today={today} />
      <section id="historico" className="scroll-mt-6">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-display text-[28px] leading-none">Histórico</h2>
          <span className="text-xs text-muted-foreground">{filteredTransactions.length} de {transactions.length}</span>
        </div>
        <div className="mt-4 grid gap-3 rounded-[1.5rem] bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs font-medium text-muted-foreground">Mês<input className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 text-sm font-normal text-foreground" onChange={(event) => setMonthFilter(event.target.value)} type="month" value={monthFilter} /></label>
          <label className="space-y-1 text-xs font-medium text-muted-foreground">Categoria<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 text-sm font-normal text-foreground" onChange={(event) => setCategoryFilter(event.target.value)} value={categoryFilter}><option value="">Todas</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className="space-y-1 text-xs font-medium text-muted-foreground">Responsável<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 text-sm font-normal text-foreground" onChange={(event) => setResponsibleFilter(event.target.value)} value={responsibleFilter}><option value="">Todos</option><option value="casal">Casal</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
          <label className="space-y-1 text-xs font-medium text-muted-foreground">Conta<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 text-sm font-normal text-foreground" onChange={(event) => setAccountFilter(event.target.value)} value={accountFilter}><option value="">Todas</option><option value="sem-conta">Sem conta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.nickname}</option>)}</select></label>
        </div>
        {filteredTransactions.length ? (
          <div className="mt-4 space-y-3">
            {filteredTransactions.map((transaction) => {
              const category = categoryById.get(transaction.category_id);
              const account = transaction.account_id ? accountById.get(transaction.account_id) : null;
              const responsible = transaction.responsible_member_id ? memberById.get(transaction.responsible_member_id)?.display_name ?? "Membro" : "Casal";
              const isIncome = transaction.kind === "income";
              return (
                <article className="flex flex-col gap-3 rounded-[20px] bg-surface px-3.5 py-3" key={`${transaction.id}-${transaction.updated_at ?? ""}`}>
                  <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white">{isIncome ? <ArrowDownLeft size={18} aria-hidden="true" /> : <ArrowUpRight size={18} aria-hidden="true" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{transaction.description}</p>
                    <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                      <span>{formatTransactionDate(transaction.transaction_date)}</span><span>·</span><span>{category?.name ?? "Categoria"}</span><span>·</span><span>{responsible}</span>
                      {account ? <><span>·</span><span>{account.nickname}</span></> : null}
                    </div>
                  </div>
                  <p className={`shrink-0 text-sm font-extrabold ${isIncome ? "text-positive" : ""}`}>{isIncome ? "+" : "−"}{formatCurrency(transaction.amount)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 border-t border-ink/10 pt-3">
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
          <div className="mt-4 rounded-[2rem] border border-dashed border-ink/30 px-6 py-10 text-center">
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
    // limpa só os textos; as escolhas por botão continuam marcadas
    for (const name of ["amount", "description"]) {
      const input = formRef.current?.elements.namedItem(name);
      if (input instanceof HTMLInputElement) input.value = "";
    }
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

  const field = "mt-1.5 h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 text-base font-medium";
  const chip = "flex h-10 shrink-0 cursor-pointer items-center rounded-full border-[1.5px] border-ink bg-white px-4 text-[13px] font-bold peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-ink/25";

  return (
    <section id="novo" className="scroll-mt-6 rounded-[32px] bg-surface p-[18px] md:p-6">
      <form action={action} className="grid gap-x-6 md:grid-cols-2" onSubmit={validate} ref={formRef}>
        <fieldset className="flex rounded-full bg-white p-1 md:col-span-2">
          <legend className="sr-only">Tipo</legend>
          {(["expense", "income"] as const).map((option) => (
            <label key={option} className="flex-1">
              <input type="radio" name="kind" value={option} checked={kind === option} onChange={() => { setKind(option); setCategoryId(categories.find((category) => category.kind === option)?.id ?? ""); }} className="peer sr-only" />
              <span className="flex h-11 cursor-pointer items-center justify-center rounded-full text-sm font-bold text-muted-foreground peer-checked:bg-ink peer-checked:font-extrabold peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-ink/25">{option === "expense" ? "Despesa" : "Receita"}</span>
            </label>
          ))}
        </fieldset>
        <label className="mt-4 mb-1 block text-center md:col-span-2">
          <span className="text-xs text-muted-foreground">Valor</span>
          <span className="flex items-center justify-center gap-2 text-5xl font-extrabold tracking-tight">R$
            <input autoComplete="off" className="w-[5.5em] rounded-xl bg-transparent text-left placeholder:text-muted-foreground" inputMode="decimal" name="amount" placeholder="0,00" required />
          </span>
        </label>
        <label className="mt-3 block text-[13px] font-bold">Descrição<input className={field} maxLength={160} name="description" placeholder="Ex.: Compra no mercado" required /></label>
        <label className="mt-3 block text-[13px] font-bold">Data<input className={field} defaultValue={today} name="transactionDate" required type="date" /></label>
        <fieldset className="mt-3.5 min-w-0 md:col-span-2">
          <legend className="text-[13px] font-bold">Categoria</legend>
          <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1 md:flex-wrap">
            {availableCategories.map((category) => (
              <label key={category.id} className="shrink-0">
                <input type="radio" name="categoryId" value={category.id} checked={categoryId === category.id} onChange={() => setCategoryId(category.id)} className="peer sr-only" />
                <span className={chip}>{category.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-3 min-w-0">
          <legend className="text-[13px] font-bold">Responsável</legend>
          <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1">
            {[{ id: "", display_name: "Casal" }, ...members].map((member) => (
              <label key={member.id || "casal"} className="shrink-0">
                <input type="radio" name="responsibleMemberId" value={member.id} defaultChecked={member.id === ""} className="peer sr-only" />
                <span className={chip}>{member.display_name.split(" ")[0]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="mt-3 block text-[13px] font-bold">Conta<select className={field} defaultValue="" name="accountId"><option value="">Sem vínculo com conta</option>{accounts.filter((account) => account.is_active !== false).map((account) => <option key={account.id} value={account.id}>{account.bank_name}, {account.nickname}</option>)}</select></label>
        {clientError || state.error ? <p aria-live="polite" className="mt-3 text-sm text-destructive md:col-span-2">{clientError || state.error}</p> : null}
        <button className="mt-4 h-[52px] cursor-pointer rounded-full bg-lime text-sm font-extrabold tracking-[0.06em] uppercase disabled:opacity-60 md:col-span-2" disabled={pending || categories.length === 0} type="submit">{pending ? "Salvando…" : "Salvar lançamento"}</button>
        {!categories.length ? <p className="mt-2 text-xs text-muted-foreground md:col-span-2">Cadastre as categorias da casa antes de criar lançamentos.</p> : null}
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

  return <form action={action} className="mt-4 grid gap-3 rounded-xl bg-surface p-4 sm:grid-cols-2" onSubmit={validate}>
    <input name="transactionId" type="hidden" value={transaction.id} />
    <label className="space-y-1 text-sm font-medium">Tipo<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" name="kind" onChange={(event) => { const next = event.target.value as TransactionKind; setKind(next); setCategoryId(categories.find((category) => category.kind === next)?.id ?? ""); }} value={kind}><option value="expense">Despesa</option><option value="income">Receita</option></select></label>
    <label className="space-y-1 text-sm font-medium">Valor<input className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue={String(transaction.amount).replace(".", ",")} inputMode="decimal" name="amount" required /></label>
    <label className="space-y-1 text-sm font-medium">Descrição<input className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue={transaction.description} maxLength={160} name="description" required /></label>
    <label className="space-y-1 text-sm font-medium">Data<input className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue={transaction.transaction_date} name="transactionDate" required type="date" /></label>
    <label className="space-y-1 text-sm font-medium">Categoria<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" name="categoryId" onChange={(event) => setCategoryId(event.target.value)} required value={categoryId}><option disabled value="">Selecione</option>{availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
    <label className="space-y-1 text-sm font-medium">Conta<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal" defaultValue={transaction.account_id ?? ""} name="accountId"><option value="">Sem vínculo com conta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.nickname} · {account.bank_name}{account.is_active === false ? " (inativa)" : ""}</option>)}</select></label>
    <label className="space-y-1 text-sm font-medium sm:col-span-2">Responsável<select className="h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 font-normal sm:max-w-[calc(50%-0.375rem)]" defaultValue={transaction.responsible_member_id ?? ""} name="responsibleMemberId"><option value="">Casal</option>{members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
    {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
    <button className="h-12 rounded-full bg-primary px-6 text-sm font-extrabold tracking-[0.04em] text-primary-foreground uppercase hover:bg-primary/85 disabled:opacity-60 sm:col-span-2" disabled={pending || !availableCategories.length} type="submit">{pending ? "Salvando…" : "Salvar alterações"}</button>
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
