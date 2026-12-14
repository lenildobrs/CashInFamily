"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import {
  accountBalanceSchema,
  accountCreateSchema,
  accountStatusSchema,
  accountUpdateSchema,
} from "@/lib/validation/account";

export type AccountActionState = { error?: string; success?: boolean };

async function requireSecondFactor() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  return { supabase, userId: data.claims.sub };
}

export async function saveAccountAction(_: AccountActionState, formData: FormData): Promise<AccountActionState> {
  const accountId = formData.get("accountId");
  const fields = {
    ownerMemberId: formData.get("ownerMemberId"),
    bankName: formData.get("bankName"),
    type: formData.get("type"),
    nickname: formData.get("nickname"),
  };

  if (accountId !== null && typeof accountId !== "string") return { error: "Identificador de conta inválido." };

  if (typeof accountId === "string" && accountId.length > 0) {
    const parsed = accountUpdateSchema.safeParse({ ...fields, accountId });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados da conta." };

    const { supabase } = await requireSecondFactor();
    const { data: member, error: memberError } = await supabase
      .from("household_members")
      .select("id")
      .eq("id", parsed.data.ownerMemberId)
      .maybeSingle();
    if (memberError || !member) return { error: "Selecione um titular desta casa." };

    const { data, error } = await supabase
      .from("accounts")
      .update({
        owner_member_id: parsed.data.ownerMemberId,
        bank_name: parsed.data.bankName,
        type: parsed.data.type,
        nickname: parsed.data.nickname,
      })
      .eq("id", parsed.data.accountId)
      .select("id")
      .maybeSingle();
    if (error || !data) return { error: "Não foi possível atualizar a conta." };
  } else {
    const parsed = accountCreateSchema.safeParse({
      ...fields,
      currentBalance: formData.get("currentBalance"),
    });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados da conta." };

    const { supabase, userId } = await requireSecondFactor();
    const { data: member, error: memberError } = await supabase
      .from("household_members")
      .select("id, household_id")
      .eq("id", parsed.data.ownerMemberId)
      .maybeSingle();
    if (memberError || !member || !userId) return { error: "Selecione um titular desta casa." };

    const { error } = await supabase.from("accounts").insert({
      household_id: member.household_id,
      owner_member_id: parsed.data.ownerMemberId,
      bank_name: parsed.data.bankName,
      type: parsed.data.type,
      nickname: parsed.data.nickname,
      current_balance: parsed.data.currentBalance,
      created_by: userId,
    });
    if (error) return { error: "Não foi possível cadastrar a conta. Confira os dados e tente novamente." };
  }

  revalidatePath("/accounts");
  revalidatePath("/");
  return { success: true };
}

export async function updateAccountBalanceAction(_: AccountActionState, formData: FormData): Promise<AccountActionState> {
  const parsed = accountBalanceSchema.safeParse({
    accountId: formData.get("accountId"),
    currentBalance: formData.get("currentBalance"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira o saldo informado." };

  const { supabase } = await requireSecondFactor();
  const { data, error } = await supabase
    .from("accounts")
    .update({ current_balance: parsed.data.currentBalance })
    .eq("id", parsed.data.accountId)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: "Não foi possível atualizar o saldo desta conta." };

  revalidatePath("/accounts");
  revalidatePath("/");
  return { success: true };
}

export async function setAccountActiveAction(_: AccountActionState, formData: FormData): Promise<AccountActionState> {
  const parsed = accountStatusSchema.safeParse({
    accountId: formData.get("accountId"),
    isActive: formData.get("isActive"),
  });
  if (!parsed.success) return { error: "Conta inválida." };

  const { supabase } = await requireSecondFactor();
  const { data, error } = await supabase
    .from("accounts")
    .update({ is_active: parsed.data.isActive })
    .eq("id", parsed.data.accountId)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: "Não foi possível atualizar o status da conta." };

  revalidatePath("/accounts");
  revalidatePath("/");
  return { success: true };
}
