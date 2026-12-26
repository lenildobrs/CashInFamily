import { redirect } from "next/navigation";
import { Suspense } from "react";

import { CategoryManager } from "./category-manager";
import { AppShell } from "@/components/app-shell";
import { HouseholdChip } from "@/components/household-chip";
import { ContentSkeleton } from "@/components/content-skeleton";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { categoryIcons } from "@/lib/validation/category";

export default function CategoriesPage() {
  return <AppShell footer={<Suspense fallback={null}><HouseholdChip /></Suspense>}><Suspense fallback={<ContentSkeleton />}><CategoriesContent /></Suspense></AppShell>;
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
    <div className="space-y-8">
      <PageHeader title="Categorias" description="Organize os gastos e as receitas do casal." />
      {error ? <p className="mt-8 rounded-xl border border-border bg-white p-5 text-sm leading-6 text-muted-foreground">Não foi possível carregar as categorias. Confira se as migrações foram aplicadas ao Supabase.</p> : <CategoryManager categories={(categories ?? []) as Array<{ id: string; name: string; kind: "income" | "expense"; color: string; icon: (typeof categoryIcons)[number]; is_default: boolean; updated_at: string }>} />}
    </div>
  );
}
