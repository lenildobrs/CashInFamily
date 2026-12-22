"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { categoryIdSchema, categoryMutationSchema } from "@/lib/validation/category";

export type CategoryActionState = { error?: string; success?: boolean };

async function requireSecondFactor() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");
  return { supabase, userId: data.claims.sub };
}

export async function saveCategoryAction(_: CategoryActionState, formData: FormData): Promise<CategoryActionState> {
  const categoryId = formData.get("categoryId");
  const parsed = categoryMutationSchema.safeParse({
    categoryId: typeof categoryId === "string" && categoryId.length > 0 ? categoryId : undefined,
    name: formData.get("name"),
    kind: formData.get("kind"),
    color: formData.get("color"),
    icon: formData.get("icon"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados da categoria." };

  const { supabase, userId } = await requireSecondFactor();
  if (parsed.data.categoryId) {
    const { data, error } = await supabase
      .from("categories")
      .update({ name: parsed.data.name, color: parsed.data.color, icon: parsed.data.icon })
      .eq("id", parsed.data.categoryId)
      .select("id")
      .maybeSingle();
    if (error || !data) return { error: "Não foi possível atualizar a categoria. Confira se ela ainda existe." };
  } else {
    const { data: membership, error: membershipError } = await supabase
      .from("household_members")
      .select("household_id")
      .eq("user_id", userId ?? "")
      .maybeSingle();
    if (membershipError || !membership || !userId) return { error: "Não foi possível identificar sua casa." };

    const { error } = await supabase.from("categories").insert({
      household_id: membership.household_id,
      name: parsed.data.name,
      kind: parsed.data.kind,
      color: parsed.data.color,
      icon: parsed.data.icon,
      is_default: false,
      created_by: userId,
    });
    if (error) return { error: "Não foi possível criar a categoria. Talvez já exista uma com esse nome." };
  }

  revalidatePath("/categories");
  return { success: true };
}

export async function deleteCategoryAction(_: CategoryActionState, formData: FormData): Promise<CategoryActionState> {
  const parsed = categoryIdSchema.safeParse(formData.get("categoryId"));
  if (!parsed.success) return { error: "Categoria inválida." };

  const { supabase } = await requireSecondFactor();
  const { data, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", parsed.data)
    .eq("is_default", false)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: "Não foi possível excluir. Categorias padrão não podem ser removidas." };

  revalidatePath("/categories");
  return { success: true };
}
