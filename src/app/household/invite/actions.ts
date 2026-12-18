"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type CreateInviteState = { code?: string; error?: string };

export async function createInviteAction(state: CreateInviteState, formData: FormData): Promise<CreateInviteState> {
  void state;
  void formData;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");

  const { data: membership, error: membershipError } = await supabase
    .from("household_members")
    .select("role")
    .eq("user_id", data.claims.sub)
    .maybeSingle();
  if (membershipError || membership?.role !== "owner") {
    return { error: "Somente o responsável da casa pode gerar um convite." };
  }

  const { data: code, error } = await supabase.rpc("create_household_invite");
  if (error || typeof code !== "string" || !/^[0-9a-f]{64}$/.test(code)) {
    return { error: "Não foi possível gerar o convite. Confira se a casa já tem dois membros. Se ainda houver uma vaga, tente novamente." };
  }
  return { code };
}
