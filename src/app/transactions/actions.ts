"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import {
  transactionCreateSchema,
  transactionDeleteSchema,
  transactionUpdateSchema,
} from "@/lib/validation/transaction";

export type TransactionActionState = { error?: string; success?: boolean };

async function requireSecondFactor() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  return { supabase, userId: data.claims.sub };
}

async function validateReferences(
  supabase: Awaited<ReturnType<typeof createClient>>,
  householdId: string,
  values: { kind: "income" | "expense"; categoryId: string; accountId?: string; responsibleMemberId?: string },
) {
  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id")
    .eq("id", values.categoryId)
    .eq("household_id", householdId)
    .eq("kind", values.kind)
    .maybeSingle();
  if (categoryError || !category) return "A categoria não corresponde ao tipo ou à casa deste lançamento.";

  if (values.accountId) {
    const { data: account, error: accountError } = await supabase
      .from("accounts")
      .select("id")
      .eq("id", values.accountId)
      .eq("household_id", householdId)
      .maybeSingle();
    if (accountError || !account) return "Selecione uma conta desta casa.";
  }

  if (values.responsibleMemberId) {
    const { data: member, error: memberError } = await supabase
      .from("household_members")
      .select("id")
      .eq("id", values.responsibleMemberId)
      .eq("household_id", householdId)
      .maybeSingle();
    if (memberError || !member) return "Selecione um responsável desta casa.";
  }

  return null;
}

export async function createTransactionAction(_: TransactionActionState, formData: FormData): Promise<TransactionActionState> {
  const parsed = transactionCreateSchema.safeParse({
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    transactionDate: formData.get("transactionDate"),
    description: formData.get("description"),
    categoryId: formData.get("categoryId"),
    accountId: formData.get("accountId"),
    responsibleMemberId: formData.get("responsibleMemberId"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados do lançamento." };

  const { supabase, userId } = await requireSecondFactor();
  if (!userId) return { error: "Não foi possível identificar sua sessão." };

  const { data: membership, error: membershipError } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId ?? "")
    .maybeSingle();
  if (membershipError || !membership) return { error: "Não foi possível identificar sua casa." };

  const referenceError = await validateReferences(supabase, membership.household_id, parsed.data);
  if (referenceError) return { error: referenceError };

  const { error } = await supabase.from("transactions").insert({
    household_id: membership.household_id,
    kind: parsed.data.kind,
    amount: parsed.data.amount,
    transaction_date: parsed.data.transactionDate,
    description: parsed.data.description,
    category_id: parsed.data.categoryId,
    account_id: parsed.data.accountId ?? null,
    responsible_member_id: parsed.data.responsibleMemberId ?? null,
    created_by: userId,
  });
  if (error) return { error: "Não foi possível salvar o lançamento. Confira os dados e tente novamente." };

  revalidatePath("/transactions");
  revalidatePath("/");
  return { success: true };
}

export async function updateTransactionAction(_: TransactionActionState, formData: FormData): Promise<TransactionActionState> {
  const parsed = transactionUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados do lançamento." };

  const { supabase, userId } = await requireSecondFactor();
  const { data: membership, error: membershipError } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId ?? "")
    .maybeSingle();
  if (membershipError || !membership) return { error: "Não foi possível identificar sua casa." };

  const referenceError = await validateReferences(supabase, membership.household_id, parsed.data);
  if (referenceError) return { error: referenceError };

  const { data, error } = await supabase
    .from("transactions")
    .update({
      kind: parsed.data.kind,
      amount: parsed.data.amount,
      transaction_date: parsed.data.transactionDate,
      description: parsed.data.description,
      category_id: parsed.data.categoryId,
      account_id: parsed.data.accountId ?? null,
      responsible_member_id: parsed.data.responsibleMemberId ?? null,
    })
    .eq("id", parsed.data.transactionId)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: "Não foi possível atualizar o lançamento." };

  revalidatePath("/transactions");
  revalidatePath("/");
  return { success: true };
}

export async function deleteTransactionAction(_: TransactionActionState, formData: FormData): Promise<TransactionActionState> {
  const parsed = transactionDeleteSchema.safeParse(formData.get("transactionId"));
  if (!parsed.success) return { error: "Identificador de lançamento inválido." };

  const { supabase } = await requireSecondFactor();
  const { data, error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", parsed.data)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: "Não foi possível excluir o lançamento." };

  revalidatePath("/transactions");
  revalidatePath("/");
  return { success: true };
}
