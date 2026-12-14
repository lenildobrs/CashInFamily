import { z } from "zod";

export const categoryIcons = [
  "BriefcaseBusiness", "Sparkles", "Gift", "Palmtree", "CircleEllipsis", "House",
  "ReceiptText", "ShoppingBasket", "CarFront", "HeartPulse", "Dumbbell", "Repeat",
  "BookOpen", "PartyPopper", "Bike", "Percent", "Landmark", "Tag", "Wallet",
] as const;

export const categoryIdSchema = z.uuid();

export const categoryMutationSchema = z.object({
  categoryId: categoryIdSchema.optional(),
  name: z.string().trim().min(1, "Informe o nome da categoria.").max(60, "Use até 60 caracteres."),
  kind: z.enum(["income", "expense"]),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Escolha uma cor válida."),
  icon: z.enum(categoryIcons),
});
