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
    driverId: z.string().trim().optional(),
    driverFirstName: z.string().trim().max(80, "Le prénom est trop long.").optional(),
    driverLastName: z.string().trim().max(80, "Le nom est trop long.").optional(),
    driverPhone: z.string().trim().max(25, "Le numéro de téléphone est trop long.").optional(),
    driverLicenseNumber: z.string().trim().max(30, "Le numéro de permis est trop long.").optional(),
    evidencePhotoData: z.array(z.string().max(1_500_000)).max(2).optional(),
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
  .superRefine((value, context) => {
    validateDateTime(value, context);
    if (!value.driverId) {
      if (!(value.driverFirstName ?? "").trim() || !(value.driverLastName ?? "").trim()) {
        context.addIssue({ code: "custom", path: ["driverId"], message: "Choisissez un conducteur ou saisissez ses coordonnées." });
      }
      if ((value.driverFirstName ?? "").length < 2) context.addIssue({ code: "custom", path: ["driverFirstName"], message: "Saisissez le prénom du conducteur." });
      if ((value.driverLastName ?? "").length < 2) context.addIssue({ code: "custom", path: ["driverLastName"], message: "Saisissez le nom du conducteur." });
      if ((value.driverPhone ?? "").length < 8) context.addIssue({ code: "custom", path: ["driverPhone"], message: "Saisissez un numéro de téléphone valide." });
      if (value.driverLicenseNumber && !/^[A-Za-z0-9* -]{4,30}$/.test(value.driverLicenseNumber)) context.addIssue({ code: "custom", path: ["driverLicenseNumber"], message: "Vérifiez le numéro de permis." });
    }
  });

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
