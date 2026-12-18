import "server-only";
import { createHash } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

/**
 * Sesión de GitHub del lado del servidor. El token va cifrado (AES-256-GCM) en una cookie httpOnly:
 * el código del navegador, incluido el de las plantillas, nunca lo ve.
 */

export const SESSION_COOKIE = "constela_gh";
export const STATE_COOKIE = "constela_gh_state";
export const COOKIE_PATH = "/api/github";
export const SESSION_HOURS = 8;
/** Solo se pide crear Gists: Constela no puede leer ni cambiar repositorios. */
export const SCOPE = "gist";

export { safeReturn, sameValue, seal, unseal, type Session } from "./github-session";

export function githubConfig() {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const secret = process.env.SESSION_SECRET;
  if (!clientId || !clientSecret || !secret || secret.length < 32) return null;
  return { clientId, clientSecret, key: createHash("sha256").update(secret).digest() };
}

export function cookieOptions(request: NextRequest, maxAge: number) {
  return {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax" as const,
    path: COOKIE_PATH,
    maxAge,
  };
}

/** Las peticiones que cambian algo solo se aceptan desde la propia página, no desde otro sitio ni desde el iframe aislado. */
export function sameOrigin(request: NextRequest): boolean {
  return request.headers.get("origin") === request.nextUrl.origin;
}

export function redirectUri(request: NextRequest): string {
  return `${request.nextUrl.origin}/api/github/callback`;
}

export function clearSession(response: NextResponse, request: NextRequest) {
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(request, 0));
}

export const GITHUB_HEADERS = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "Constela",
};
