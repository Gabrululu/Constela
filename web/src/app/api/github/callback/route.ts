import { NextResponse, type NextRequest } from "next/server";
import {
  cookieOptions,
  GITHUB_HEADERS,
  githubConfig,
  redirectUri,
  safeReturn,
  sameValue,
  seal,
  SESSION_COOKIE,
  SESSION_HOURS,
  STATE_COOKIE,
} from "@/lib/github-server";

/** GitHub vuelve aquí con un código de un solo uso; se cambia por un token sin que pase por el navegador. */
export async function GET(request: NextRequest) {
  const config = githubConfig();
  const [expected = "", saved = "/"] = (request.cookies.get(STATE_COOKIE)?.value ?? "").split("|");
  const back = new URL(safeReturn(saved), request.nextUrl.origin);
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state") ?? "";

  const finish = (result: "connected" | "error", session?: string) => {
    back.searchParams.set("github", result);
    const response = NextResponse.redirect(back);
    response.cookies.set(STATE_COOKIE, "", cookieOptions(request, 0));
    if (session) response.cookies.set(SESSION_COOKIE, session, cookieOptions(request, SESSION_HOURS * 3600));
    return response;
  };

  if (!config || !code || !expected || !sameValue(state, expected)) return finish("error");

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: config.clientId, client_secret: config.clientSecret, code, redirect_uri: redirectUri(request) }),
    });
    const { access_token: token } = (await tokenResponse.json()) as { access_token?: string };
    if (!token) return finish("error");

    const userResponse = await fetch("https://api.github.com/user", { headers: { ...GITHUB_HEADERS, Authorization: `Bearer ${token}` } });
    if (!userResponse.ok) return finish("error");
    const { login } = (await userResponse.json()) as { login: string };
    return finish("connected", seal({ token, login }, config.key));
  } catch {
    return finish("error");
  }
}
