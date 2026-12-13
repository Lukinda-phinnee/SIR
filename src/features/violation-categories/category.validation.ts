import { z } from "zod";

const fineAmountSchema = z
  .string()
  .trim()
  .min(1, "Le montant est requis.")
  .transform((value) => value.replace(/\s/g, "").replace(",", "."))
  .refine(
    (value) => /^\d{1,6}(\.\d{1,2})?$/.test(value),
    "Saisissez un montant valide avec au maximum deux décimales.",
  )
  .refine(
    (value) => Number(value) > 0 && Number(value) <= 999_999.99,
    "Le montant doit être positif et inférieur à 1 000 000 €.",
  )
  .transform((value) => Number(value).toFixed(2));

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(80, "Le nom ne peut pas dépasser 80 caractères.")
    .transform((value) => value.replace(/\s+/g, " ")),
  description: z
    .string()
    .trim()
    .max(500, "La description ne peut pas dépasser 500 caractères.")
    .optional()
    .transform((value) => (value ? value : null)),
  fineAmount: fineAmountSchema,
});

export const categoryListQuerySchema = z.object({
  q: z.string().trim().max(100).optional().catch(""),
  statut: z.enum(["all", "active", "inactive"]).catch("all"),
  page: z.coerce.number().int().min(1).catch(1),
});

export const categoryIdSchema = z.string().min(1, "Identifiant manquant.");
export const categoryStatusSchema = z.object({
  categoryId: z.string().min(1),
  nextActive: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CategoryListQuery = z.infer<typeof categoryListQuerySchema>;
