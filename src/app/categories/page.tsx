import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MainNavigation } from "../main-navigation";

import { CategoryManager } from "./category-manager";
import { createClient } from "@/lib/supabase/server";

export default function CategoriesPage() {
  return <Suspense fallback={<main role="status" className="min-h-screen p-6">Carregando categorias…</main>}><CategoriesContent /></Suspense>;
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
    <div className="min-h-dvh bg-[#f5f8f7] text-[#103835] [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#b65a14] [&_:is(input,select,button,summary,a)]:scroll-mb-32 [&_:is(input,select,button,summary,a)]:touch-manipulation">
      <a href="#categorias" className="sr-only focus:not-sr-only">Ir às categorias</a>
      <header className="mx-auto max-w-5xl px-4 py-5 sm:px-8">
        <h1 className="text-2xl font-bold tracking-tight">Categorias</h1>
      </header>
      <MainNavigation current="/categories" />
      <main id="categorias" className="mx-auto max-w-5xl px-4 pb-[calc(8rem+env(safe-area-inset-bottom))] sm:px-8 md:pb-12">
        {error ? (
          <form action="/categories" className="rounded-2xl bg-white p-5">
            Não foi possível carregar as categorias.{" "}
            <button type="submit" className="min-h-11 font-semibold underline hover:text-[#006554]">Tentar novamente</button>
          </form>
        ) : (
          <CategoryManager categories={(categories ?? []) as Parameters<typeof CategoryManager>[0]["categories"]} />
        )}
      </main>
    </div>
  );
}
