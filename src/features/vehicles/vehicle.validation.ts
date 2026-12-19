import { normalizePlate, PLATE_TYPES, plateFormatMatches } from "./vehicle-utils";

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

    .transform(normalizePlate),

  plateType: z.enum(PLATE_TYPES).optional(),

  registrationPlace: z.string().trim().max(150).optional(),

  chassisNumber: z.string().trim().max(50).optional(),

  manufacturingYear: z.string().optional(),

  certificateReference: z.string().trim().max(100).optional(),

  registrationDate: z.string().optional(),

  documentNotes: z.string().trim().max(1000).optional(),

  habitualDriverId: z.string().trim().max(100).optional(),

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

  ownerIdNumber: z.string().trim().max(100).optional(),
  ownerName: z

    .string()

    .trim()

    .min(2, "Le nom du propriétaire doit contenir au moins 2 caractères.")

    .max(100, "Le nom du propriétaire est trop long."),

  ownerPhone: z

    .string()

    .trim()

    .refine(v => !v || v.length >= 6, "Le téléphone du propriétaire est trop court.")

    .max(30, "Le téléphone du propriétaire est trop long."),

}).refine(v => !v.plateType || plateFormatMatches(v.registrationNumber, v.plateType),

  { path: ["registrationNumber"], message: "Format incompatible avec le type de plaque choisi." })

  .refine(v => !v.manufacturingYear || /^\d{4}$/.test(v.manufacturingYear) && Number(v.manufacturingYear) >= 1900 && Number(v.manufacturingYear) <= new Date().getFullYear(),

    { path: ["manufacturingYear"], message: "Année invalide." })

  .refine(v => !v.registrationDate || /^\d{4}-\d{2}-\d{2}$/.test(v.registrationDate) && !Number.isNaN(Date.parse(v.registrationDate)) && new Date(v.registrationDate).toISOString().slice(0,10) === v.registrationDate,

    { path: ["registrationDate"], message: "Date invalide." });



export const vehicleListQuerySchema = z.object({

  q: z.string().trim().max(100).optional().catch(""),

  type: z.enum(["all", ...VEHICLE_TYPES]).catch("all"),

  proprietaire: z.string().trim().max(100).optional().catch(""),

  page: z.coerce.number().int().min(1).catch(1),

});



export const vehicleIdSchema = z.object({

  vehicleId: z.string().min(1, "Identifiant véhicule manquant."),

});



export type VehicleInput = z.infer<typeof vehicleInputSchema>;

export type VehicleListQuery = z.infer<typeof vehicleListQuerySchema>;

