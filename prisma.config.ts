import "dotenv/config";
import { defineConfig, env } from "prisma/config";

/**
 * Prisma 7 configuration.
 *
 * The Prisma CLI (migrations, introspection, seed) uses the direct Neon URL.
 * The application runtime uses the pooled DATABASE_URL through the pg driver
 * adapter declared in src/lib/db/prisma.ts.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
