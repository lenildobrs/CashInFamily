import { z } from "zod";

export const householdSchema = z.object({
  householdName: z.string().trim().min(1, "Informe o nome da casa.").max(80, "Use até 80 caracteres."),
  displayName: z.string().trim().min(1, "Informe seu nome.").max(80, "Use até 80 caracteres."),
});
