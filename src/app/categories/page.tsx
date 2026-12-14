import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Tags } from "lucide-react";

import { CategoryManager } from "./category-manager";
import { createClient } from "@/lib/supabase/server";
import { categoryIcons } from "@/lib/validation/category";

export default function CategoriesPage() {
  return <Suspense fallback={<main className="min-h-screen" />}><CategoriesContent /></Suspense>;
}

async function CategoriesContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, kind, color, icon, is_default, updated_at")
    .order("kind")
    .order("name");

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
      <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" href="/"><ArrowLeft size={16} /> Voltar ao painel</Link>
      <div className="mt-6 flex size-12 items-center justify-center rounded-2xl bg-[#e3eadf] text-[#526b55]"><Tags size={22} /></div>
      <p className="mt-6 text-sm font-medium text-[#71856e]">Organização</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Categorias</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Personalize as categorias compartilhadas da casa. As categorias padrão podem ser renomeadas e ter cor e ícone alterados.</p>
      {error ? <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Não foi possível carregar as categorias. Confira se as migrações foram aplicadas ao Supabase.</p> : <CategoryManager categories={(categories ?? []) as Array<{ id: string; name: string; kind: "income" | "expense"; color: string; icon: (typeof categoryIcons)[number]; is_default: boolean; updated_at: string }>} />}
    </main>
  );
}
