import { NextResponse, type NextRequest } from "next/server";
import { clearSession, GITHUB_HEADERS, githubConfig, sameOrigin, SESSION_COOKIE, unseal } from "@/lib/github-server";

/** Cierra la sesión y revoca el token en GitHub, para que no quede activo aunque alguien copiara la cookie. */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const config = githubConfig();
  const session = config ? unseal(request.cookies.get(SESSION_COOKIE)?.value, config.key) : null;
  if (config && session) {
    const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
    await fetch(`https://api.github.com/applications/${config.clientId}/token`, {
      method: "DELETE",
      headers: { ...GITHUB_HEADERS, Authorization: `Basic ${basic}`, "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: session.token }),
    }).catch(() => undefined);
  }
  const response = NextResponse.json({ ok: true });
  clearSession(response, request);
  return response;
}
