import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * Prisma 7 configuration.
 *
 * - `DATABASE_URL` (Neon pooled) is used by the application at runtime through
 *   the pg driver adapter (src/lib/db/prisma.ts).
 * - Migrations, introspection and seeding require the direct connection:
 *   Neon exports it as `DATABASE_URL_UNPOOLED`. `DIRECT_URL` remains supported
 *   as an explicit override for non-Neon or legacy environments.
 */
const directUrl =
  process.env.DIRECT_URL ?? process.env.DATABASE_URL_UNPOOLED;

if (!directUrl) {
  throw new Error(
    "DIRECT_URL ou DATABASE_URL_UNPOOLED est requis pour les commandes Prisma (migrations, seed).",
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: directUrl,
  },
});
