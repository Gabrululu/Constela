import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, githubConfig, redirectUri, safeReturn, SCOPE, STATE_COOKIE } from "@/lib/github-server";

/** Lleva a la página de autorización de GitHub. El `state` evita que otro sitio complete el inicio de sesión. */
export function GET(request: NextRequest) {
  const config = githubConfig();
  const back = safeReturn(request.nextUrl.searchParams.get("return"));
  if (!config) return NextResponse.redirect(new URL(back, request.nextUrl.origin));

  const state = randomBytes(24).toString("base64url");
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", redirectUri(request));
  url.searchParams.set("scope", SCOPE);
  url.searchParams.set("state", state);

  const response = NextResponse.redirect(url);
  response.cookies.set(STATE_COOKIE, `${state}|${back}`, cookieOptions(request, 600));
  return response;
}
