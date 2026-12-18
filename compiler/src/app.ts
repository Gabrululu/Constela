import type { IncomingMessage, ServerResponse } from "node:http";
import { LIMITS, type BuildEvent, type Runner } from "./runner.ts";

export type AppOptions = {
  runner: Runner;
  allowedOrigins: string[];
  maxConcurrent: number;
  maxQueued: number;
  ratePerMinute: number;
  /** Proxies de confianza delante del servicio (0 = ninguno). Cada uno añade una IP al final de X-Forwarded-For. */
  trustProxy: number;
  now?: () => number;
};

/** Cola FIFO con un máximo de builds simultáneos. */
export function createLimiter(maxConcurrent: number, maxQueued: number) {
  let active = 0;
  const waiting: Array<() => void> = [];
  return {
    tryAcquire(): Promise<void> | null {
      if (active < maxConcurrent) {
        active += 1;
        return Promise.resolve();
      }
      if (waiting.length >= maxQueued) return null;
      return new Promise((resolve) => waiting.push(resolve));
    },
    release() {
      const next = waiting.shift();
      if (next) next();
      else active -= 1;
    },
  };
}

/** Máximo de IPs que recuerda el límite por minuto, para que la memoria no crezca sin fin. */
const MAX_TRACKED_CLIENTS = 10_000;

export function createRateLimiter(perMinute: number, now: () => number) {
  const hits = new Map<string, number[]>();
  let lastSweep = 0;
  return (key: string): boolean => {
    const cutoff = now() - 60_000;
    // Limpieza periódica: olvida las IPs sin peticiones en el último minuto.
    if (now() - lastSweep > 60_000 || hits.size > MAX_TRACKED_CLIENTS) {
      lastSweep = now();
      for (const [client, times] of hits) {
        if (!times.some((time) => time > cutoff)) hits.delete(client);
      }
      // Si aun así hay demasiadas (muchas IPs distintas a la vez), se descartan las más antiguas.
      for (const client of hits.keys()) {
        if (hits.size <= MAX_TRACKED_CLIENTS) break;
        hits.delete(client);
      }
    }
    const recent = (hits.get(key) ?? []).filter((time) => time > cutoff);
    if (recent.length >= perMinute) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now());
    hits.set(key, recent);
    return true;
  };
}

/** Lee el cuerpo hasta maxBytes. Si se pasa, deja de leer en ese momento y devuelve null. */
function readBody(req: IncomingMessage, maxBytes: number): Promise<string | null> {
  const declared = Number(req.headers["content-length"]);
  if (Number.isFinite(declared) && declared > maxBytes) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let done = false;
    const onData = (chunk: Buffer) => {
      size += chunk.length;
      if (size <= maxBytes) return void chunks.push(chunk);
      done = true;
      req.off("data", onData);
      req.pause();
      resolve(null);
    };
    req.on("data", onData);
    req.on("end", () => {
      if (!done) resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", (error) => {
      if (!done) reject(error);
    });
  });
}

/**
 * IP del cliente para el límite por minuto. Las primeras entradas de X-Forwarded-For las puede escribir
 * cualquiera; solo son fiables las que añadieron los proxies propios, contando desde la derecha.
 */
export function clientAddress(req: IncomingMessage, trustedProxies: number): string {
  const socket = req.socket.remoteAddress || "unknown";
  if (trustedProxies < 1) return socket;
  const hops = String(req.headers["x-forwarded-for"] ?? "")
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean);
  return hops[hops.length - trustedProxies] || socket;
}

function sendJson(res: ServerResponse, status: number, body: object) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

export function createApp(options: AppOptions) {
  const limiter = createLimiter(options.maxConcurrent, options.maxQueued);
  const allowRate = createRateLimiter(options.ratePerMinute, options.now ?? Date.now);

  return async (req: IncomingMessage, res: ServerResponse) => {
    const origin = req.headers.origin;
    if (origin && options.allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }
    if (req.method === "GET" && req.url === "/health") return sendJson(res, 200, { ok: true });
    if (req.method !== "POST" || req.url !== "/compile") return sendJson(res, 404, { error: "not_found" });
    // Solo el navegador desde la web permitida. Sin Origin (scripts, curl) también se rechaza: no frena
    // a quien lo falsifique, pero sí el uso casual del servicio desde fuera de Constela.
    if (!origin || !options.allowedOrigins.includes(origin)) return sendJson(res, 403, { error: "origin_not_allowed" });

    const client = clientAddress(req, options.trustProxy);
    if (!allowRate(client)) return sendJson(res, 429, { error: "rate_limited" });

    const raw = await readBody(req, LIMITS.codeBytes * 2);
    if (raw === null) {
      // Cierra la conexión para no seguir recibiendo el resto del cuerpo.
      res.setHeader("Connection", "close");
      return sendJson(res, 413, { error: "code_too_large" });
    }

    let code: unknown;
    try {
      code = JSON.parse(raw).code;
    } catch {
      return sendJson(res, 400, { error: "invalid_json" });
    }
    if (typeof code !== "string" || !code.trim()) return sendJson(res, 400, { error: "missing_code" });
    if (Buffer.byteLength(code) > LIMITS.codeBytes) return sendJson(res, 413, { error: "code_too_large" });

    const slot = limiter.tryAcquire();
    if (!slot) return sendJson(res, 503, { error: "busy" });
    await slot;

    res.writeHead(200, { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" });
    const emit = (event: BuildEvent) => res.write(`${JSON.stringify(event)}\n`);
    try {
      await options.runner(code, emit);
    } catch {
      emit({ type: "done", ok: false, reason: "unavailable" });
    } finally {
      limiter.release();
      res.end();
    }
  };
}
