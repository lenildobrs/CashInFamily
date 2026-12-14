"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getContinuationPath } from "@/lib/auth/continuation";

const factorIdSchema = z.uuid();
const codeSchema = z.string().regex(/^\d{6}$/);

export type MfaState = { error?: string };
export type Enrollment = { id: string; qrCode: string; secret: string };

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");
  return supabase;
}

export async function enrollTotpAction(): Promise<Enrollment | { error: string }> {
  const supabase = await requireUser();
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return { error: "Não foi possível consultar a verificação em duas etapas." };
  if (factors.totp.some((factor) => factor.status === "verified")) return { error: "Já existe um autenticador configurado. Informe o código atual." };

  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", issuer: "Finanças a Dois" });
  if (error) return { error: "Não foi possível iniciar a configuração do autenticador." };
  return { id: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

export async function verifyTotpAction(_: MfaState, formData: FormData): Promise<MfaState> {
  const parsed = z.object({ factorId: factorIdSchema, code: codeSchema }).safeParse({
    factorId: formData.get("factorId"),
    code: formData.get("code"),
  });
  if (!parsed.success) return { error: "Informe o código de seis dígitos do aplicativo autenticador." };

  const supabase = await requireUser();
  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: parsed.data.factorId });
  if (challengeError) return { error: "Não foi possível validar o autenticador. Tente novamente." };
  const { error } = await supabase.auth.mfa.verify({
    factorId: parsed.data.factorId,
    challengeId: challenge.id,
    code: parsed.data.code,
  });
  if (error) return { error: "Código incorreto ou expirado. Confira o aplicativo e tente novamente." };
  redirect(getContinuationPath(formData.get("next")?.toString()));
}
