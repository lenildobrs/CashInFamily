"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import {
  ChevronDown, Plus, BriefcaseBusiness, Sparkles, Gift, TreePalm as Palmtree, CircleEllipsis, House, ReceiptText, ShoppingBasket, CarFront, HeartPulse, Dumbbell, Repeat, BookOpen, PartyPopper, Bike, Percent, Landmark, Tag, Wallet,
} from "lucide-react";
import { categoryIcons, categoryIdSchema, categoryMutationSchema } from "@/lib/validation/category";
import { deleteCategoryAction, saveCategoryAction, type CategoryActionState } from "./actions";

type Category = {
  id: string;
  name: string;
  kind: "income" | "expense";
  color: string;
  icon: (typeof categoryIcons)[number];
  is_default: boolean;
  updated_at: string;
};

const initialState: CategoryActionState = {};
const iconLabels: Record<(typeof categoryIcons)[number], string> = {
  BriefcaseBusiness: "Trabalho", Sparkles: "Extras", Gift: "Presente", Palmtree: "Férias",
  CircleEllipsis: "Outros", House: "Casa", ReceiptText: "Contas", ShoppingBasket: "Mercado",
  CarFront: "Transporte", HeartPulse: "Saúde", Dumbbell: "Academia", Repeat: "Recorrência",
  BookOpen: "Educação", PartyPopper: "Lazer", Bike: "Delivery", Percent: "Juros",
  Landmark: "Banco", Tag: "Etiqueta", Wallet: "Carteira",
};

const icons = {
  BriefcaseBusiness, Sparkles, Gift, Palmtree, CircleEllipsis, House, ReceiptText, ShoppingBasket, CarFront, HeartPulse, Dumbbell, Repeat, BookOpen, PartyPopper, Bike, Percent, Landmark, Tag, Wallet,
};
const kinds = { expense: "Despesas", income: "Receitas" } as const;
const field = "mt-1 block h-12 w-full rounded-2xl border-[1.5px] border-ink bg-white px-4 text-base font-normal placeholder:text-muted-foreground";

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [kind, setKind] = useState<Category["kind"]>("expense");
  const [message, setMessage] = useState("");
  const groups = {
    expense: categories.filter((item) => item.kind === "expense"),
    income: categories.filter((item) => item.kind === "income"),
  };

  return (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex rounded-full bg-surface p-1" role="group" aria-label="Tipo de categoria">
          {(["expense", "income"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={kind === option}
              className="min-h-12 flex-1 cursor-pointer rounded-full px-6 text-sm font-bold text-muted-foreground transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:text-white md:flex-none"
              onClick={() => { setKind(option); setMessage(""); }}
            >
              {kinds[option]} <span className="font-medium opacity-80">({groups[option].length})</span>
            </button>
          ))}
        </div>
        {(["expense", "income"] as const).map((option) => (
          <details key={option} hidden={kind !== option} className="group md:relative">
            <summary className="flex h-12 cursor-pointer list-none items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-extrabold tracking-[0.04em] text-primary-foreground uppercase transition-colors hover:bg-primary/85 [&::-webkit-details-marker]:hidden">
              <Plus size={18} strokeWidth={2.6} aria-hidden="true" className="transition-transform group-open:rotate-45" />
              Nova categoria
            </summary>
            <div className="mt-3 rounded-[2rem] bg-surface p-5 md:absolute md:right-0 md:z-20 md:w-96 md:shadow-xl">
              <p className="mb-3 text-sm text-muted-foreground">Nova categoria de {option === "expense" ? "despesa" : "receita"}</p>
              <CategoryForm kind={option} onSuccess={setMessage} />
            </div>
          </details>
        ))}
      </div>
      <p role="status" className="mt-3 text-sm font-bold text-ink empty:mt-0">{message}</p>
      <h2 className="sr-only">{kinds[kind]}</h2>
      {groups[kind].length === 0 && (
        <p className="mt-6 rounded-[2rem] border border-dashed border-ink/30 px-6 py-10 text-center text-sm text-muted-foreground">Ainda não há categorias de {kind === "expense" ? "despesa" : "receita"}. Use o botão acima para criar a primeira.</p>
      )}
      <div className="mt-5 grid grid-cols-2 items-start gap-3 md:grid-cols-3 xl:grid-cols-4">
        {categories.map((category) => (
          <details key={`${category.id}-${category.updated_at}`} hidden={category.kind !== kind}
            className="group rounded-[1.75rem] bg-surface open:col-span-full open:bg-white open:shadow-[0_8px_28px_rgba(12,42,10,0.08)]">
            <summary className="flex cursor-pointer list-none flex-col gap-3 p-4 group-open:flex-row group-open:items-center [&::-webkit-details-marker]:hidden">
              <CategoryMark icon={category.icon} color={category.color} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold">{category.name}</span>
                <span className="mt-1 inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-muted-foreground group-open:bg-surface">{category.is_default ? "Padrão" : "Sua"}</span>
              </span>
              <ChevronDown aria-hidden="true" size={18} className="hidden shrink-0 group-open:block group-open:rotate-180" />
            </summary>
            <div className="px-4 pb-4"><CategoryForm category={category} kind={category.kind} onSuccess={setMessage} /></div>
          </details>
        ))}
      </div>
    </>
  );
}

function CategoryMark({ icon, color }: Pick<Category, "icon" | "color">) {
  const Icon = icons[icon] ?? Tag;
  return (
    <svg aria-hidden="true" className="size-12 shrink-0" viewBox="0 0 40 40">
      <rect width="40" height="40" rx="14" fill={color} fillOpacity=".2" />
      <Icon x="10" y="10" width="20" height="20" color="#0c2a0a" />
      <circle cx="34" cy="34" r="4.5" fill={color} stroke="white" strokeWidth="1.5" />
    </svg>
  );
}

function CategoryForm({ category, kind, onSuccess }: {
  category?: Category;
  kind: Category["kind"];
  onSuccess: (message: string) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState(category?.color ?? "#00856e");
  const [icon, setIcon] = useState<Category["icon"]>(category?.icon ?? "Tag");
  const [clientError, setClientError] = useState("");

  const [state, action, pending] = useActionState(async (previous: CategoryActionState, data: FormData) => {
    const deleting = data.get("intent") === "delete";
    const result = deleting
      ? await deleteCategoryAction(previous, data)
      : await saveCategoryAction(previous, data);
    if (result.success) {
      const panel = form.current?.closest("details");
      if (panel) {
        panel.open = false;
        panel.querySelector("summary")?.focus();
      }
      if (!category) {
        setName("");
        setColor("#00856e");
        setIcon("Tag");
      }
      onSuccess(deleting ? "Categoria excluída." : "Categoria salva.");
    }
    return result;
  }, initialState);

  function validate(event: FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const deleting = submitter instanceof HTMLButtonElement && submitter.value === "delete";
    const parsed = deleting
      ? categoryIdSchema.safeParse(category?.id)
      : categoryMutationSchema.safeParse({ categoryId: category?.id, name, kind, color, icon });
    onSuccess("");
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira os dados da categoria.");
      return;
    }
    setClientError("");
    if (deleting && !window.confirm(`Excluir a categoria “${category?.name}”? Essa ação não pode ser desfeita.`)) {
      event.preventDefault();
    }
  }

  return (
    <form ref={form} action={action} onSubmit={validate} className="grid gap-3 text-sm font-medium">
      {category && <input name="categoryId" type="hidden" value={category.id} />}
      <input name="kind" type="hidden" value={kind} />
      <label>Nome da categoria
        <input className={field} autoComplete="off" maxLength={60} name="name" value={name}
          onChange={(event) => setName(event.target.value)} placeholder={kind === "expense" ? "Mercado…" : "Salário…"} required />
      </label>
      <div className="flex items-end gap-3">
        <label>Cor
          <input className="mt-1 block size-12 cursor-pointer rounded-2xl border-[1.5px] border-ink bg-white p-1"
            name="color" type="color" value={color} onChange={(event) => setColor(event.target.value)} />
        </label>
        <label className="min-w-0 flex-1">Ícone
          <select name="icon" className={field} value={icon} onChange={(event) => setIcon(event.target.value as Category["icon"])}>
            {categoryIcons.map((key) => <option key={key} value={key}>{iconLabels[key]}</option>)}
          </select>
        </label>
        <CategoryMark icon={icon} color={color} />
      </div>
      {(clientError || state.error) && <p role="alert" className="text-destructive">{clientError || state.error}</p>}
      <button type="submit" name="intent" value="save" disabled={pending}
        className="min-h-12 rounded-full bg-primary px-6 font-extrabold tracking-[0.04em] text-primary-foreground uppercase hover:bg-primary/85 disabled:opacity-60">
        {pending ? "Aguarde…" : category ? "Salvar alterações" : "Adicionar categoria"}
      </button>
      {category && !category.is_default && (
        <button type="submit" name="intent" value="delete" formNoValidate disabled={pending}
          className="min-h-11 text-destructive hover:underline disabled:opacity-60">
          Excluir categoria
        </button>
      )}
    </form>
  );
}
