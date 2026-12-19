import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/db/prisma";
import { getServerEnv } from "@/lib/env";
import { AUTH_COOKIE_PREFIX } from "@/lib/auth/constants";
import { isInternalRole } from "@/types/domain";

const env = getServerEnv();
const isProduction = process.env.NODE_ENV === "production";

/**
 * Authentification Better Auth :
 * - mots de passe hachés et vérifiés par Better Auth (jamais en clair) ;
 * - sessions persistées en base et identifiées par un cookie HttpOnly ;
 * - champs métier firstName, lastName, role et isActive non modifiables par
 *   l'utilisateur lors de l'inscription (input: false pour role/isActive).
 */
export const auth = betterAuth({
  appName: "VIAROUTE",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.BETTER_AUTH_URL],
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  session: {
    expiresIn: 60 * 60 * 8,
    updateAge: 60 * 15,
    // La session est toujours relue en base afin qu'une désactivation
    // de compte prenne effet immédiatement.
    cookieCache: { enabled: false },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 20,
  },
  user: {
    additionalFields: {
      firstName: {
        type: "string",
        required: true,
        input: true,
      },
      lastName: {
        type: "string",
        required: true,
        input: true,
      },
      role: {
        type: "string",
        required: false,
        input: false,
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { isActive: true, role: true },
          });

          return (
            user?.isActive === true &&
            isInternalRole(user.role)
          );
        },
      },
    },
  },
  advanced: {
    cookiePrefix: AUTH_COOKIE_PREFIX,
    useSecureCookies: isProduction,
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      path: "/",
    },
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
