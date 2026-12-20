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
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-[#eef1e9] text-[#17251d] [overflow-wrap:anywhere] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#8bac35] [&_:is(input,select,button,summary,a)]:scroll-mb-32 [&_:is(input,select,button,summary,a)]:touch-manipulation">
      <a href="#categorias" className="sr-only focus:not-sr-only">Ir às categorias</a>
      <header className="px-5 py-5">
        <h1 className="text-2xl font-bold tracking-tight">Categorias</h1>
      </header>
      <MainNavigation current="/categories" />
      <main id="categorias" className="px-4 pb-[calc(7rem+env(safe-area-inset-bottom))]">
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
