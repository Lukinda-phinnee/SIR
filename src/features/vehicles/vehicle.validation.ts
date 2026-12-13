import { z } from "zod";
import { VEHICLE_TYPES } from "@/types/domain";

export const vehicleInputSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(2, "L'immatriculation est trop courte.")
    .max(20, "L'immatriculation est trop longue.")
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9 -]*$/,
      "L'immatriculation ne peut contenir que des lettres, chiffres, espaces et tirets.",
    )
    .transform((value) =>
      value.replace(/\s+/g, " ").trim().toUpperCase(),
    ),
  make: z
    .string()
    .trim()
    .min(2, "La marque doit contenir au moins 2 caractères.")
    .max(50, "La marque est trop longue."),
  model: z
    .string()
    .trim()
    .min(1, "Le modèle est requis.")
    .max(50, "Le modèle est trop long."),
  color: z
    .string()
    .trim()
    .min(2, "La couleur doit contenir au moins 2 caractères.")
    .max(30, "La couleur est trop longue."),
  vehicleType: z.enum(VEHICLE_TYPES, {
    error: "Sélectionnez un type de véhicule valide.",
  }),
  driverId: z.string().min(1, "Sélectionnez un conducteur."),
});

export const vehicleListQuerySchema = z.object({
  q: z.string().trim().max(100).optional().catch(""),
  type: z.enum(["all", ...VEHICLE_TYPES]).catch("all"),
  conducteur: z.string().trim().max(100).optional().catch("all"),
  page: z.coerce.number().int().min(1).catch(1),
});

export const vehicleIdSchema = z.object({
  vehicleId: z.string().min(1, "Identifiant véhicule manquant."),
});

export type VehicleInput = z.infer<typeof vehicleInputSchema>;
export type VehicleListQuery = z.infer<typeof vehicleListQuerySchema>;
