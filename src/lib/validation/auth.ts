import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Informe um e-mail válido.").max(254),
  password: z.string().min(12, "A senha precisa ter pelo menos 12 caracteres.").max(128),
});
