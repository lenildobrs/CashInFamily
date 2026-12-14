import { z } from "zod";

export const accountTypes = ["checking", "savings", "payment", "investment"] as const;

export const accountFieldsSchema = z.object({
  ownerMemberId: z.uuid("Selecione quem é o titular."),
  bankName: z.string().trim().min(1, "Informe o banco ou instituição.").max(80, "Use até 80 caracteres."),
  type: z.enum(accountTypes),
  nickname: z.string().trim().min(1, "Informe um apelido para a conta.").max(60, "Use até 60 caracteres."),
});

export const accountCreateSchema = accountFieldsSchema.extend({
  currentBalance: z.string()
    .trim()
    .regex(/^-?(?:0|[1-9]\d{0,9})(?:[,.]\d{1,2})?$/, "Informe um saldo com até 10 dígitos e 2 casas decimais, sem separador de milhar.")
    .transform((value) => value.replace(",", ".")),
});

export const accountUpdateSchema = accountFieldsSchema.extend({
  accountId: z.uuid(),
});

export const accountBalanceSchema = z.object({
  accountId: z.uuid(),
  currentBalance: z.string()
    .trim()
    .regex(/^-?(?:0|[1-9]\d{0,9})(?:[,.]\d{1,2})?$/, "Informe um saldo com até 10 dígitos e 2 casas decimais, sem separador de milhar.")
    .transform((value) => value.replace(",", ".")),
});

export const accountStatusSchema = z.object({
  accountId: z.uuid(),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true"),
});
