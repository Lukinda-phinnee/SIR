import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { AUTH_COOKIE_PREFIX } from "@/lib/auth/constants";

/**
 * Vérification optimiste de la présence du cookie de session.
 * La véritable validation (session + rôle + isActive) est faite côté serveur
 * dans les layouts, pages, actions et services.
 */
export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request, {
    cookiePrefix: AUTH_COOKIE_PREFIX,
  });

  if (!sessionCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/infractions/:path*",
    "/conducteurs/:path*",
    "/vehicules/:path*",
    "/amendes/:path*",
    "/types-infractions/:path*",
    "/rapports/:path*",
    "/utilisateurs/:path*",
    "/activites/:path*",
    "/parametres/:path*",
    "/profil/:path*",
  ],
};
