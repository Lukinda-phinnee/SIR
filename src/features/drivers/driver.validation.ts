import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("L'adresse e-mail est invalide."));

const dateOfBirthSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value),
    "La date de naissance est invalide.",
  )
  .refine((value) => {
    if (!value) return true;
    const birthDate = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(birthDate.getTime())) return false;
    const today = new Date();
    const age =
      (today.getTime() - birthDate.getTime()) / (365.25 * 24 * 3600 * 1000);
    return birthDate < today && age >= 16 && age <= 120;
  }, "Le conducteur doit avoir entre 16 et 120 ans.")
  .transform((value) => value || null);

export const driverInputSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, "Le prénom doit contenir au moins 2 caractères.")
    .max(80, "Le prénom est trop long."),
  lastName: z
    .string()
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(80, "Le nom est trop long."),
  driverLicenseNumber: z
    .string()
    .trim()
    .min(4, "Le numéro de permis doit contenir au moins 4 caractères.")
    .max(30, "Le numéro de permis est trop long.")
    .regex(
      /^[A-Za-z0-9-]+$/,
      "Le numéro de permis ne peut contenir que des lettres, chiffres et tirets.",
    )
    .transform((value) => value.toUpperCase()),
  phone: z
    .string()
    .trim()
    .min(8, "Le numéro de téléphone est trop court.")
    .max(25, "Le numéro de téléphone est trop long.")
    .regex(
      /^[+0-9 ().-]+$/,
      "Le numéro de téléphone contient des caractères invalides.",
    ),
  address: z
    .string()
    .trim()
    .max(200, "L'adresse est trop longue.")
    .optional()
    .transform((value) => (value ? value : null)),
  dateOfBirth: dateOfBirthSchema.optional(),
});

export const driverListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  compte: z.enum(["all", "linked", "unlinked"]).catch("all"),
  page: z.coerce.number().int().min(1).catch(1),
});

export const driverIdSchema = z.string().min(1, "Identifiant conducteur manquant.");

export const linkDriverAccountSchema = z.object({
  driverId: z.string().min(1),
  email: emailSchema,
});

export type DriverInput = z.infer<typeof driverInputSchema>;
export type DriverListQuery = z.infer<typeof driverListQuerySchema>;
