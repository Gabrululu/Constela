import { NextResponse, type NextRequest } from "next/server";
import { githubConfig, SESSION_COOKIE, unseal } from "@/lib/github-server";

/** Dice si el servidor tiene GitHub configurado y con qué usuario hay sesión. Nunca devuelve el token. */
export function GET(request: NextRequest) {
  const config = githubConfig();
  const session = config ? unseal(request.cookies.get(SESSION_COOKIE)?.value, config.key) : null;
  return NextResponse.json(
    { configured: Boolean(config), login: session?.login ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
