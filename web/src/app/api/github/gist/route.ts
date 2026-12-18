import { NextResponse, type NextRequest } from "next/server";
import { clearSession, GITHUB_HEADERS, githubConfig, sameOrigin, SESSION_COOKIE, unseal } from "@/lib/github-server";

const MAX_FILES = 5;
const MAX_BYTES = 256 * 1024;
const FILE_NAME = /^[A-Za-z0-9._-]{1,80}$/;

type Body = { description?: unknown; public?: unknown; files?: unknown };

/** Crea un Gist con la cuenta de la persona. Valida todo lo que llega antes de enviarlo a GitHub. */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const config = githubConfig();
  if (!config) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const session = unseal(request.cookies.get(SESSION_COOKIE)?.value, config.key);
  if (!session) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });

  const raw = await request.text();
  if (raw.length > MAX_BYTES) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let body: Body;
  try {
    body = JSON.parse(raw) as Body;
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const entries = body.files && typeof body.files === "object" ? Object.entries(body.files as Record<string, unknown>) : [];
  const valid =
    entries.length > 0 &&
    entries.length <= MAX_FILES &&
    entries.every(([name, content]) => FILE_NAME.test(name) && typeof content === "string" && content.trim().length > 0);
  if (!valid) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const description = typeof body.description === "string" ? body.description.slice(0, 200) : "Constela";
  const response = await fetch("https://api.github.com/gists", {
    method: "POST",
    headers: { ...GITHUB_HEADERS, Authorization: `Bearer ${session.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      description,
      public: body.public === true,
      files: Object.fromEntries(entries.map(([name, content]) => [name, { content }])),
    }),
  });

  if (response.status === 401) {
    const result = NextResponse.json({ error: "not_signed_in" }, { status: 401 });
    clearSession(result, request);
    return result;
  }
  if (!response.ok) return NextResponse.json({ error: "github_error", status: response.status }, { status: 502 });
  const gist = (await response.json()) as { html_url: string };
  return NextResponse.json({ url: gist.html_url });
}
