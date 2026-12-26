"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { householdSchema } from "@/lib/validation/household";

export type HouseholdSetupState = { error?: string };

async function requireSecondFactor() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect("/mfa");
  return { supabase, userId: data.claims.sub };
}

export async function createHouseholdAction(
  _: HouseholdSetupState,
  formData: FormData,
): Promise<HouseholdSetupState> {
  const parsed = householdSchema.safeParse({
    householdName: formData.get("householdName"),
    displayName: formData.get("displayName"),
  });
  if (!parsed.success) return { error: "Confira o nome da casa e seu nome de exibição." };

  const { supabase, userId } = await requireSecondFactor();
  const { data: existingMembership, error: membershipError } = await supabase
    .from("household_members")
    .select("id")
    .eq("user_id", userId ?? "")
    .maybeSingle();

  if (membershipError) return { error: "Não foi possível verificar sua casa. Tente novamente." };
  if (existingMembership) redirect("/");

  const { error } = await supabase.rpc("create_household", {
    p_name: parsed.data.householdName,
    p_display_name: parsed.data.displayName,
  });
  if (error) return { error: "Não foi possível criar a casa. Tente novamente." };

  redirect("/");
}
