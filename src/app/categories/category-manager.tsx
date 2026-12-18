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
const field = "mt-1 block h-11 w-full rounded-xl border border-[#819d98] bg-white px-3 text-base font-normal placeholder:text-[#526b68]";

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [kind, setKind] = useState<Category["kind"]>("expense");
  const [message, setMessage] = useState("");
  const groups = {
    expense: categories.filter((item) => item.kind === "expense"),
    income: categories.filter((item) => item.kind === "income"),
  };

  return (
    <>
      <div className="rounded-3xl bg-[#063e3b] p-4 text-white sm:p-6">
        <div className="flex rounded-xl bg-[#174f4c] p-1" role="group" aria-label="Tipo de categoria">
          {(["expense", "income"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={kind === option}
              className="min-h-11 flex-1 cursor-pointer rounded-lg text-sm font-semibold hover:bg-white/10 aria-pressed:bg-white aria-pressed:text-[#063e3b]"
              onClick={() => { setKind(option); setMessage(""); }}
            >
              {kinds[option]} ({groups[option].length})
            </button>
          ))}
        </div>
        {(["expense", "income"] as const).map((option) => (
          <details key={option} hidden={kind !== option} className="group mt-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-[#8bf0ca] hover:underline">
              <Plus size={18} aria-hidden="true" className="group-open:rotate-45" />
              Nova categoria de {option === "expense" ? "despesa" : "receita"}
            </summary>
            <div className="rounded-2xl bg-white p-4 text-[#103835]">
              <CategoryForm kind={option} onSuccess={setMessage} />
            </div>
          </details>
        ))}
      </div>
      <p role="status" className="mt-3 text-sm font-medium text-[#006554] empty:mt-0">{message}</p>
      <h2 className="sr-only">{kinds[kind]}</h2>
      {groups[kind].length === 0 && (
        <p className="mt-6 text-sm text-[#476460]">Ainda não há categorias de {kind === "expense" ? "despesa" : "receita"}. Use o botão acima para criar a primeira.</p>
      )}
      <div className="mt-5 grid items-start gap-x-8 sm:grid-cols-2">
        {categories.map((category) => (
          <details key={`${category.id}-${category.updated_at}`} hidden={category.kind !== kind}
            className="group border-b border-[#d8e4e1] open:rounded-2xl open:bg-white open:px-3 open:pb-3">
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 py-3 hover:text-[#006554]">
              <CategoryMark icon={category.icon} color={category.color} />
              <span className="min-w-0 flex-1 font-semibold">{category.name}</span>
              <span className="text-xs text-[#476460]">{category.is_default ? "Padrão" : "Personalizada"}</span>
              <ChevronDown aria-hidden="true" size={18} className="shrink-0 group-open:rotate-180" />
            </summary>
            <CategoryForm category={category} kind={category.kind} onSuccess={setMessage} />
          </details>
        ))}
      </div>
    </>
  );
}

function CategoryMark({ icon, color }: Pick<Category, "icon" | "color">) {
  const Icon = icons[icon] ?? Tag;
  return (
    <svg aria-hidden="true" className="size-10 shrink-0" viewBox="0 0 40 40">
      <rect width="40" height="40" rx="13" fill={color} fillOpacity=".18" />
      <Icon x="10" y="10" width="20" height="20" />
      <circle cx="34" cy="34" r="5" fill={color} stroke="white" />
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
          <input className="mt-1 block size-11 cursor-pointer rounded-xl border border-[#819d98] bg-white p-1"
            name="color" type="color" value={color} onChange={(event) => setColor(event.target.value)} />
        </label>
        <label className="min-w-0 flex-1">Ícone
          <select name="icon" className={field} value={icon} onChange={(event) => setIcon(event.target.value as Category["icon"])}>
            {categoryIcons.map((key) => <option key={key} value={key}>{iconLabels[key]}</option>)}
          </select>
        </label>
        <CategoryMark icon={icon} color={color} />
      </div>
      {(clientError || state.error) && <p role="alert" className="text-[#a43f26]">{clientError || state.error}</p>}
      <button type="submit" name="intent" value="save" disabled={pending}
        className="min-h-11 rounded-xl bg-[#006554] px-3 font-semibold text-white hover:bg-[#064e46] disabled:opacity-60">
        {pending ? "Aguarde…" : category ? "Salvar alterações" : "Adicionar categoria"}
      </button>
      {category && !category.is_default && (
        <button type="submit" name="intent" value="delete" formNoValidate disabled={pending}
          className="min-h-11 text-[#a43f26] hover:underline disabled:opacity-60">
          Excluir categoria
        </button>
      )}
    </form>
  );
}
