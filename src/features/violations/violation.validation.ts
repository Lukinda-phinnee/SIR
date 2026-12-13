import { z } from "zod";
import {
  combineLocalDateAndTime,
  isValidIsoDate,
} from "@/lib/date-time";
import { VIOLATION_STATUSES } from "@/types/domain";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const dateField = z
  .string()
  .trim()
  .refine(isValidIsoDate, "Saisissez une date valide.");

const timeField = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Saisissez une heure valide (HH:MM).");

const locationField = z
  .string()
  .trim()
  .min(3, "Le lieu doit contenir au moins 3 caractères.")
  .max(200, "Le lieu ne peut pas dépasser 200 caractères.");

const descriptionField = z
  .string()
  .trim()
  .max(1000, "La description ne peut pas dépasser 1 000 caractères.")
  .optional()
  .transform((value) => (value ? value : null));

function validateDateTime(
  values: { date: string; time: string },
  context: z.RefinementCtx,
) {
  const violationDate = combineLocalDateAndTime(values.date, values.time);

  if (!violationDate) {
    context.addIssue({
      code: "custom",
      message: "La date et l'heure sont invalides.",
      path: ["date"],
    });
    return;
  }

  const now = new Date();
  const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);
  const earliest = new Date("2000-01-01T00:00:00.000Z");

  if (violationDate > fiveMinutesFromNow) {
    context.addIssue({
      code: "custom",
      message: "La date de l'infraction ne peut pas être dans le futur.",
      path: ["date"],
    });
  }

  if (violationDate < earliest) {
    context.addIssue({
      code: "custom",
      message: "La date de l'infraction est antérieure à la période acceptée.",
      path: ["date"],
    });
  }
}

const violationDetailFields = {
  date: dateField,
  time: timeField,
  location: locationField,
  description: descriptionField,
};

export const violationCreateSchema = z
  .object({
    vehicleId: z.string().min(1, "Sélectionnez un véhicule."),
    categoryId: z.string().min(1, "Sélectionnez une catégorie."),
    idempotencyKey: z
      .string()
      .regex(UUID_REGEX, "Clé d'idempotence invalide."),
    confirmed: z.enum(["true"], {
      error: "Vous devez confirmer la vérification des informations.",
    }),
    ...violationDetailFields,
  })
  .superRefine(validateDateTime);

export const violationEditSchema = z
  .object({
    violationId: z.string().min(1),
    ...violationDetailFields,
  })
  .superRefine(validateDateTime);

const optionalFilterDate = z
  .string()
  .trim()
  .refine(
    (value) => !value || isValidIsoDate(value),
    "Date de filtre invalide.",
  )
  .catch("");

export const violationListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  categorie: z.string().trim().max(100).catch("all"),
  statut: z.enum(["all", ...VIOLATION_STATUSES]).catch("all"),
  agent: z.string().trim().max(100).catch("all"),
  du: optionalFilterDate,
  au: optionalFilterDate,
  page: z.coerce.number().int().min(1).catch(1),
});

const reasonField = z
  .string()
  .trim()
  .min(5, "Le motif doit contenir au moins 5 caractères.")
  .max(500, "Le motif ne peut pas dépasser 500 caractères.");

export const violationCancelSchema = z.object({
  violationId: z.string().min(1),
  reason: reasonField,
});

export const violationDisputeSchema = z.object({
  violationId: z.string().min(1),
  reason: reasonField,
});

export const violationResolveDisputeSchema = z.object({
  violationId: z.string().min(1),
  reason: reasonField,
});

export type ViolationCreateInput = z.infer<typeof violationCreateSchema>;
export type ViolationEditInput = z.infer<typeof violationEditSchema>;
export type ViolationListQuery = z.infer<typeof violationListQuerySchema>;
