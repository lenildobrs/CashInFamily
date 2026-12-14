import { z } from "zod";

const transactionAmountSchema = z.string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,9})(?:[,.]\d{1,2})?$/, "Informe um valor positivo com até 2 casas decimais, sem separador de milhar.")
  .transform((value) => value.replace(",", "."))
  .refine((value) => /[1-9]/.test(value), "O valor precisa ser maior que zero.");

const optionalUuidSchema = z.preprocess(
  (value) => value === "" || value === null ? undefined : value,
  z.uuid().optional(),
);

export const transactionCreateSchema = z.object({
  kind: z.enum(["income", "expense"]),
  amount: transactionAmountSchema,
  transactionDate: z.iso.date(),
  description: z.string().trim().min(1, "Informe uma descrição.").max(160, "Use até 160 caracteres."),
  categoryId: z.uuid("Selecione uma categoria."),
  accountId: optionalUuidSchema,
  responsibleMemberId: optionalUuidSchema,
});

export const transactionUpdateSchema = transactionCreateSchema.extend({
  transactionId: z.uuid(),
});

export const transactionDeleteSchema = z.uuid();
