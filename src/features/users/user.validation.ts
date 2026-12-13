import { z } from "zod";
import { emailSchema, passwordSchema } from "@/lib/validations/auth";
import { ROLES } from "@/types/domain";

const nameField = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `Le ${label} doit contenir au moins 2 caractères.`)
    .max(80, `Le ${label} est trop long.`);

const roleField = z.enum(ROLES, {
  error: "Sélectionnez un rôle valide.",
});

export const userCreateSchema = z
  .object({
    firstName: nameField("prénom"),
    lastName: nameField("nom"),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirmez le mot de passe."),
    role: roleField,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

export const userUpdateSchema = z.object({
  userId: z.string().min(1, "Utilisateur introuvable."),
  firstName: nameField("prénom"),
  lastName: nameField("nom"),
  role: roleField,
});

export const userStatusSchema = z.object({
  userId: z.string().min(1, "Utilisateur introuvable."),
  isActive: z
    .enum(["true", "false"], {
      error: "Statut de compte invalide.",
    })
    .transform((value) => value === "true"),
});

export const userListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).catch(1),
});

export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
export type UserStatusInput = z.infer<typeof userStatusSchema>;
export type UserListQuery = z.infer<typeof userListQuerySchema>;
