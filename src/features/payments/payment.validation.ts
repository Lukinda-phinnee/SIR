import { z } from "zod";
import { isValidIsoDate } from "@/lib/date-time";
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "@/types/domain";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const referenceField = z
  .string()
  .trim()
  .min(3, "Saisissez une référence d'infraction.")
  .max(50, "La référence est trop longue.")
  .transform((value) => value.toUpperCase());

/**
 * Montant saisi sous forme de chaîne, converti en Decimal côté service.
 * Le séparateur décimal virgule est accepté pour le clavier français.
 * Aucun `Number()` n'intervient dans le calcul monétaire.
 */
const amountField = z
  .string()
  .trim()
  .min(1, "Saisissez un montant.")
  .transform((value) => value.replace(",", "."))
  .pipe(
    z
      .string()
      .regex(
        /^(?!0+(?:\.0{1,2})?$)\d{1,10}(?:\.\d{1,2})?$/,
        "Saisissez un montant positif avec au maximum deux décimales.",
      ),
  );

const paymentMethodField = z.enum(PAYMENT_METHODS, {
  error: "Sélectionnez un mode de paiement.",
});

const notesField = z
  .string()
  .trim()
  .max(500, "Les notes ne peuvent pas dépasser 500 caractères.")
  .optional()
  .transform((value) => (value ? value : null));

export const paymentCreateSchema = z.object({
  violationReference: referenceField,
  amount: amountField,
  paymentMethod: paymentMethodField,
  notes: notesField,
  idempotencyKey: z
    .string()
    .regex(UUID_REGEX, "Clé d'idempotence invalide."),
  confirmed: z.enum(["true"], {
    error: "Vous devez confirmer la vérification du paiement.",
  }),
});

export const paymentLookupSchema = z.object({
  violationReference: referenceField,
});

export const paymentRefundSchema = z.object({
  paymentId: z.string().min(1, "Paiement introuvable."),
  reason: z
    .string()
    .trim()
    .min(10, "Le motif doit contenir au moins 10 caractères.")
    .max(500, "Le motif ne peut pas dépasser 500 caractères."),
  idempotencyKey: z
    .string()
    .regex(UUID_REGEX, "Clé d'idempotence invalide."),
  confirmed: z.enum(["true"], {
    error: "Vous devez confirmer le remboursement.",
  }),
});

const optionalFilterDate = z
  .string()
  .trim()
  .refine(
    (value) => !value || isValidIsoDate(value),
    "Date de filtre invalide.",
  )
  .catch("");

export const paymentListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  methode: z.enum(["all", ...PAYMENT_METHODS]).catch("all"),
  statut: z.enum(["all", ...PAYMENT_STATUSES]).catch("all"),
  du: optionalFilterDate,
  au: optionalFilterDate,
  page: z.coerce.number().int().min(1).catch(1),
});

export type PaymentCreateInput = z.infer<typeof paymentCreateSchema>;
export type PaymentRefundInput = z.infer<typeof paymentRefundSchema>;
export type PaymentListQuery = z.infer<typeof paymentListQuerySchema>;
