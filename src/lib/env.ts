import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL est requis.")
    .refine(
      (value) =>
        value.startsWith("postgresql://") || value.startsWith("postgres://"),
      "DATABASE_URL doit être une URL PostgreSQL.",
    ),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET doit contenir au moins 32 caractères."),
  BETTER_AUTH_URL: z.url("BETTER_AUTH_URL doit être une URL valide."),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Validation paresseuse et centralisée des secrets serveur.
 * Aucune variable n'est exposée au navigateur (pas de préfixe NEXT_PUBLIC_).
 */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join(" | ");
    throw new Error(
      `Configuration serveur invalide. Consultez .env.example. ${details}`,
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
