"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { acceptHouseholdInviteSchema } from "@/lib/validation/household-invite";

export type AcceptInviteState = { error?: string; success?: boolean };

export async function acceptInviteAction(_: AcceptInviteState, formData: FormData): Promise<AcceptInviteState> {
  const parsed = acceptHouseholdInviteSchema.safeParse({
    code: formData.get("code"),
    displayName: formData.get("displayName"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os dados informados." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(`/login?next=${encodeURIComponent("/household/accept")}`);

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel !== "aal2") redirect(`/mfa?next=${encodeURIComponent("/household/accept")}`);

  const { error } = await supabase.rpc("accept_household_invite", {
    p_code: parsed.data.code,
    p_display_name: parsed.data.displayName,
  });
  if (error) return { error: "Não foi possível aceitar. O convite pode ter expirado, já ter sido usado ou sua conta já pertencer a uma casa." };

  return { success: true };
}
