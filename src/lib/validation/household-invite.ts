import { z } from "zod";

export const householdInviteCodeSchema = z.string().regex(/^[0-9a-f]{64}$/, "O convite está inválido ou expirou.");

export const acceptHouseholdInviteSchema = z.object({
  code: householdInviteCodeSchema,
  displayName: z.string().trim().min(1, "Informe seu nome.").max(80, "Use até 80 caracteres."),
});
