"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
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

export function CategoryManager({ categories }: { categories: Category[] }) {
  return (
    <div className="mt-8 space-y-9">
      <CreateCategoryForm />
      {(["expense", "income"] as const).map((kind) => {
        const items = categories.filter((category) => category.kind === kind);
        return (
          <section key={kind}>
            <h2 className="text-lg font-semibold">{kind === "expense" ? "Despesas" : "Receitas"}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {items.map((category) => <CategoryEditor category={category} key={`${category.id}-${category.updated_at}`} />)}
              {items.length === 0 ? <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Nenhuma categoria cadastrada.</p> : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function CreateCategoryForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [clientError, setClientError] = useState("");
  const [state, action, pending] = useActionState(saveCategoryAction, initialState);

  useEffect(() => {
    if (!state.success) return;
    formRef.current?.reset();
    router.refresh();
  }, [router, state]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const parsed = categoryMutationSchema.safeParse({
      name: formData.get("name"), kind: formData.get("kind"),
      color: formData.get("color"), icon: formData.get("icon"),
    });
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira os campos.");
    } else {
      setClientError("");
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-white/80 p-5">
      <h2 className="text-base font-semibold">Nova categoria</h2>
      <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={validate} ref={formRef}>
        <label className="space-y-1.5 text-sm font-medium">Nome<input className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" maxLength={60} name="name" placeholder="Ex.: Pet" required /></label>
        <label className="space-y-1.5 text-sm font-medium">Tipo<select className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" defaultValue="expense" name="kind"><option value="expense">Despesa</option><option value="income">Receita</option></select></label>
        <label className="space-y-1.5 text-sm font-medium">Cor<input className="block h-10 w-full rounded-lg border border-border bg-white p-1" defaultValue="#78977E" name="color" type="color" /></label>
        <label className="space-y-1.5 text-sm font-medium">Ícone<select className="h-10 w-full rounded-lg border border-border bg-white px-3 font-normal" defaultValue="Tag" name="icon">{categoryIcons.map((icon) => <option key={icon} value={icon}>{iconLabels[icon]}</option>)}</select></label>
        {clientError || state.error ? <p aria-live="polite" className="text-sm text-destructive sm:col-span-2">{clientError || state.error}</p> : null}
        <button className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:col-span-2" disabled={pending} type="submit">{pending ? "Salvando…" : "Adicionar categoria"}</button>
      </form>
    </section>
  );
}

function CategoryEditor({ category }: { category: Category }) {
  const router = useRouter();
  const [clientError, setClientError] = useState("");
  const [state, saveAction, saving] = useActionState(saveCategoryAction, initialState);
  const [deleteState, removeAction, removing] = useActionState(deleteCategoryAction, initialState);

  useEffect(() => {
    if (state.success || deleteState.success) router.refresh();
  }, [deleteState, router, state]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const parsed = categoryMutationSchema.safeParse({
      categoryId: formData.get("categoryId"), name: formData.get("name"),
      kind: formData.get("kind"), color: formData.get("color"), icon: formData.get("icon"),
    });
    if (!parsed.success) {
      event.preventDefault();
      setClientError(parsed.error.issues[0]?.message ?? "Confira os dados da categoria.");
    } else {
      setClientError("");
    }
  }

  function validateDelete(event: FormEvent<HTMLFormElement>) {
    const parsed = categoryIdSchema.safeParse(new FormData(event.currentTarget).get("categoryId"));
    if (!parsed.success) {
      event.preventDefault();
      setClientError("Categoria inválida.");
    } else {
      setClientError("");
    }
  }

  return (
    <article className="rounded-2xl border border-border/80 bg-white/80 p-4">
      <form action={saveAction} className="space-y-3" onSubmit={validate}>
        <input name="categoryId" type="hidden" value={category.id} />
        <input name="kind" type="hidden" value={category.kind} />
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-full" style={{ backgroundColor: category.color }} />
          <span className="text-xs text-muted-foreground">{category.is_default ? "Padrão" : "Personalizada"} · {iconLabels[category.icon]}</span>
        </div>
        <label className="sr-only" htmlFor={`category-${category.id}`}>Nome da categoria</label>
        <input className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm" defaultValue={category.name} id={`category-${category.id}`} maxLength={60} name="name" required />
        <div className="flex items-center gap-3">
          <label aria-label="Cor da categoria" className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-white p-1"><input className="size-full cursor-pointer" defaultValue={category.color} name="color" type="color" /></label>
          <select aria-label="Ícone da categoria" className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-white px-2 text-sm" defaultValue={category.icon} name="icon">{categoryIcons.map((icon) => <option key={icon} value={icon}>{iconLabels[icon]}</option>)}</select>
          <button className="h-10 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-60" disabled={saving} type="submit">{saving ? "…" : "Salvar"}</button>
        </div>
        {clientError ? <p aria-live="polite" className="text-xs text-destructive">{clientError}</p> : null}
        {state.error ? <p aria-live="polite" className="text-xs text-destructive">{state.error}</p> : null}
      </form>
      {!category.is_default ? (
        <form action={removeAction} className="mt-2" onSubmit={validateDelete}>
          <input name="categoryId" type="hidden" value={category.id} />
          <button className="text-xs text-destructive underline-offset-4 hover:underline disabled:opacity-60" disabled={removing} type="submit">{removing ? "Excluindo…" : "Excluir categoria"}</button>
          {deleteState.error ? <p aria-live="polite" className="mt-1 text-xs text-destructive">{deleteState.error}</p> : null}
        </form>
      ) : null}
    </article>
  );
}
