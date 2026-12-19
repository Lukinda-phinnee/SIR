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

export type LoginInput = z.infer<typeof loginSchema>;
