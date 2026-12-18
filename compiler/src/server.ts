import { createServer } from "node:http";
import { createApp } from "./app.ts";
import { dockerRunner, localRunner } from "./runner.ts";

const port = Number(process.env.PORT ?? 8787);
const mode = process.env.RUNNER === "local" ? "local" : "docker";
const image = process.env.SANDBOX_IMAGE ?? "constela/soroban-sandbox:30.0.1";
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000").split(",").map((origin) => origin.trim());

const app = createApp({
  runner: mode === "local" ? localRunner() : dockerRunner(image),
  allowedOrigins,
  // El modo local comparte una sola carpeta de trabajo: nunca puede compilar dos a la vez.
  maxConcurrent: mode === "local" ? 1 : Number(process.env.MAX_CONCURRENT ?? 4),
  maxQueued: Number(process.env.MAX_QUEUED ?? 20),
  ratePerMinute: Number(process.env.RATE_PER_MINUTE ?? 10),
  // Número de proxies propios delante del servicio. "true" equivale a uno, como en Cloud Run.
  trustProxy: process.env.TRUST_PROXY === "true" ? 1 : Number(process.env.TRUST_PROXY) || 0,
});

createServer((req, res) => {
  app(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
}).listen(port, () => {
  const detail = mode === "local" ? "modo local, sin Docker" : `imagen ${image}`;
  console.log(`Compilador de Constela en http://localhost:${port} (${detail})`);
});
