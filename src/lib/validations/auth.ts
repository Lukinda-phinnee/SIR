import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "L'adresse e-mail est requise.")
  .max(254)
  .toLowerCase()
  .pipe(z.email("L'adresse e-mail est invalide."));

export const passwordSchema = z
  .string()
  .min(10, "Le mot de passe doit contenir au moins 10 caractères.")
  .max(128, "Le mot de passe ne peut pas dépasser 128 caractères.")
  .regex(/[a-z]/, "Ajoutez au moins une lettre minuscule.")
  .regex(/[A-Z]/, "Ajoutez au moins une lettre majuscule.")
  .regex(/[0-9]/, "Ajoutez au moins un chiffre.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Le mot de passe est requis.")
    .max(128, "Le mot de passe ne peut pas dépasser 128 caractères."),
});

export const registerSchema = z
  .object({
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
    email: emailSchema,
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
      .optional(),
    dateOfBirth: z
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
      .optional(),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirmez le mot de passe."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
