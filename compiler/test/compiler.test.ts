import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import type { IncomingMessage } from "node:http";
import { clientAddress, createApp, createLimiter, createRateLimiter } from "../src/app.ts";
import { createOutputParser, dockerArgs, localRunner, WASM_END, WASM_START, type BuildEvent } from "../src/runner.ts";

/** Un compilador falso: un script de Node que lee el código por stdin, como compile.sh. */
function fakeCompiler(body: string) {
  return { command: process.execPath, args: ["-e", `let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{${body}})`] };
}

async function collect(runner: ReturnType<typeof localRunner>, code: string): Promise<BuildEvent[]> {
  const events: BuildEvent[] = [];
  await runner(code, (event) => events.push(event));
  return events;
}

test("el modo local devuelve logs y WASM del script", async () => {
  const runner = localRunner({
    ...fakeCompiler(`console.log("Compilando " + s.length); console.log("${WASM_START}"); console.log("AGFzbQ=="); console.log("${WASM_END}")`),
    cwd: process.cwd(),
  });
  const events = await collect(runner, "abcd");
  assert.deepEqual(events[0], { type: "log", line: "Compilando 4" });
  assert.deepEqual(events.at(-1), { type: "done", ok: true, wasm: "AGFzbQ==" });
});

test("el modo local informa fallos y corta por tiempo", async () => {
  const failed = await collect(localRunner({ ...fakeCompiler(`console.error("error[E0425]"); process.exit(1)`), cwd: process.cwd() }), "x");
  assert.deepEqual(failed.at(-1), { type: "done", ok: false, reason: "failed" });

  const slow = await collect(localRunner({ ...fakeCompiler(`setTimeout(() => {}, 60_000)`), cwd: process.cwd(), timeoutMs: 300 }), "x");
  assert.deepEqual(slow.at(-1), { type: "done", ok: false, reason: "timeout" });

  const missing = await collect(localRunner({ command: "no-existe-este-compilador", cwd: process.cwd() }), "x");
  assert.deepEqual(missing.at(-1), { type: "done", ok: false, reason: "unavailable" });
});

test("los flags de Docker aíslan la compilación", () => {
  const args = dockerArgs("img", "name");
  assert.equal(args[args.indexOf("--network") + 1], "none");
  assert.equal(args[args.indexOf("--cap-drop") + 1], "ALL");
  assert.equal(args[args.indexOf("--memory") + 1], "1g");
  assert.ok(args.includes("--pids-limit"));
  assert.ok(!args.includes("-v") && !args.includes("--volume"), "no debe montar volúmenes");
});

test("el parser separa logs y WASM aunque lleguen partidos", () => {
  const events: BuildEvent[] = [];
  const parser = createOutputParser((event) => events.push(event));
  parser.push("Compiling foo\n<<<CONSTELA_");
  parser.push(`WASM_START>>>\nAGFz`);
  parser.push(`bQ==\n${WASM_END}\nfin`);
  assert.equal(parser.finish(), "AGFzbQ==");
  assert.deepEqual(events.map((event) => (event.type === "log" ? event.line : "")), ["Compiling foo", "fin"]);
  assert.ok(WASM_START.includes("START"));
});

test("el limitador encola y rechaza al llenarse", async () => {
  const limiter = createLimiter(1, 1);
  await limiter.tryAcquire();
  const queued = limiter.tryAcquire();
  assert.ok(queued);
  assert.equal(limiter.tryAcquire(), null);
  limiter.release();
  await queued;
});

test("la IP del cliente no se puede falsificar con X-Forwarded-For", () => {
  const request = (forwarded?: string) =>
    ({ headers: forwarded ? { "x-forwarded-for": forwarded } : {}, socket: { remoteAddress: "10.0.0.1" } }) as unknown as IncomingMessage;
  // Sin proxies de confianza se ignora la cabecera.
  assert.equal(clientAddress(request("1.1.1.1"), 0), "10.0.0.1");
  // Con uno, vale la IP que añadió ese proxy, no la que escribió el cliente al principio.
  assert.equal(clientAddress(request("6.6.6.6, 203.0.113.7"), 1), "203.0.113.7");
  assert.equal(clientAddress(request("203.0.113.7, 35.191.0.1"), 2), "203.0.113.7");
  assert.equal(clientAddress(request(), 1), "10.0.0.1");
});

test("el rate limit se reinicia después de un minuto", () => {
  let time = 0;
  const allow = createRateLimiter(1, () => time);
  assert.equal(allow("a"), true);
  assert.equal(allow("a"), false);
  assert.equal(allow("b"), true);
  time = 61_000;
  assert.equal(allow("a"), true);
});

let server: Server;
let base: string;

before(async () => {
  const app = createApp({
    runner: async (code, emit) => {
      emit({ type: "log", line: `len ${code.length}` });
      emit({ type: "done", ok: true, wasm: "AGFzbQ==" });
    },
    allowedOrigins: ["http://localhost:3000"],
    maxConcurrent: 1,
    maxQueued: 0,
    ratePerMinute: 100,
    trustProxy: 0,
  });
  server = createServer((req, res) => void app(req, res));
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => server.close());

test("POST /compile transmite eventos NDJSON", async () => {
  const res = await fetch(`${base}/compile`, { method: "POST", headers: { Origin: "http://localhost:3000" }, body: JSON.stringify({ code: "abc" }) });
  assert.equal(res.status, 200);
  const events = (await res.text()).trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(events[0], { type: "log", line: "len 3" });
  assert.equal(events[1].ok, true);
});

test("rechaza orígenes, código vacío y código demasiado grande", async () => {
  const blocked = await fetch(`${base}/compile`, {
    method: "POST",
    headers: { Origin: "https://evil.example" },
    body: JSON.stringify({ code: "abc" }),
  });
  assert.equal(blocked.status, 403);

  const empty = await fetch(`${base}/compile`, { method: "POST", headers: { Origin: "http://localhost:3000" }, body: JSON.stringify({ code: " " }) });
  assert.equal(empty.status, 400);

  const large = await fetch(`${base}/compile`, { method: "POST", headers: { Origin: "http://localhost:3000" }, body: JSON.stringify({ code: "x".repeat(70 * 1024) }) });
  assert.equal(large.status, 413);

  const noOrigin = await fetch(`${base}/compile`, { method: "POST", body: JSON.stringify({ code: "abc" }) });
  assert.equal(noOrigin.status, 403);

  const huge = await fetch(`${base}/compile`, { method: "POST", headers: { Origin: "http://localhost:3000" }, body: "x".repeat(2 * 1024 * 1024) });
  assert.equal(huge.status, 413);
});

test("el rate limit olvida las IPs inactivas", () => {
  let time = 0;
  const allow = createRateLimiter(1, () => time);
  for (let i = 0; i < 50; i++) allow(`ip-${i}`);
  time = 120_000;
  assert.equal(allow("ip-0"), true);
  assert.equal(allow("ip-0"), false);
});
