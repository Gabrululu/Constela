import { spawn, type ChildProcess, type SpawnOptions } from "node:child_process";
import { randomUUID } from "node:crypto";

export const WASM_START = "<<<CONSTELA_WASM_START>>>";
export const WASM_END = "<<<CONSTELA_WASM_END>>>";

export const LIMITS = {
  codeBytes: 64 * 1024,
  timeoutMs: 120_000,
  logBytes: 1024 * 1024,
};

export type BuildEvent =
  | { type: "log"; line: string }
  | { type: "done"; ok: true; wasm: string }
  | { type: "done"; ok: false; reason: "failed" | "timeout" | "unavailable" };

export type Runner = (code: string, emit: (event: BuildEvent) => void) => Promise<void>;

/** Flags de aislamiento: sin red, sin privilegios y con recursos acotados. No se monta ningún volumen. */
export function dockerArgs(image: string, name: string, mode: "build" | "test" = "build"): string[] {
  return [
    "run", "--rm", "-i",
    "--name", name,
    "--network", "none",
    "--cap-drop", "ALL",
    "--security-opt", "no-new-privileges",
    "--memory", "1g",
    "--memory-swap", "1g",
    "--cpus", "1",
    "--pids-limit", "256",
    "--ulimit", "fsize=268435456",
    image,
    mode,
  ];
}

/** Separa los logs del WASM aunque lleguen partidos en varios bloques. */
export function createOutputParser(emit: (event: BuildEvent) => void) {
  let buffer = "";
  let wasm = "";
  let collecting = false;
  let logged = 0;

  const line = (text: string) => {
    const clean = text.replace(/\r$/, "");
    if (clean === WASM_START) {
      collecting = true;
    } else if (clean === WASM_END) {
      collecting = false;
    } else if (collecting) {
      wasm += clean;
    } else if (clean.trim() && logged < LIMITS.logBytes) {
      logged += clean.length;
      emit({ type: "log", line: clean });
    }
  };

  return {
    push(chunk: string) {
      buffer += chunk;
      const parts = buffer.split("\n");
      buffer = parts.pop() ?? "";
      parts.forEach(line);
    },
    finish(): string {
      if (buffer) line(buffer);
      buffer = "";
      return wasm;
    },
  };
}

type ProcessSpec = {
  command: string;
  args: string[];
  options?: SpawnOptions;
  /** Cómo detener la compilación si supera el tiempo límite. */
  kill: (child: ChildProcess) => void;
  timeoutMs?: number;
};

/** Envía el código por stdin, transmite los logs y devuelve el WASM si el proceso termina bien. */
function runProcess(code: string, emit: (event: BuildEvent) => void, spec: ProcessSpec): Promise<void> {
  return new Promise((resolve) => {
    const child = spawn(spec.command, spec.args, { ...spec.options, stdio: ["pipe", "pipe", "pipe"] });
    const parser = createOutputParser(emit);
    let timedOut = false;
    let settled = false;

    const finish = (event: BuildEvent) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      emit(event);
      resolve();
    };

    const timer = setTimeout(() => {
      timedOut = true;
      spec.kill(child);
    }, spec.timeoutMs ?? LIMITS.timeoutMs);

    child.stdout?.setEncoding("utf8").on("data", (chunk: string) => parser.push(chunk));
    child.stderr?.setEncoding("utf8").on("data", (chunk: string) => parser.push(chunk));
    child.stdin?.on("error", () => {});
    child.stdin?.end(code);

    child.on("error", () => finish({ type: "done", ok: false, reason: "unavailable" }));
    child.on("close", (exitCode) => {
      const wasm = parser.finish();
      if (timedOut) return finish({ type: "done", ok: false, reason: "timeout" });
      if (exitCode === 0 && wasm) return finish({ type: "done", ok: true, wasm });
      finish({ type: "done", ok: false, reason: "failed" });
    });
  });
}

/** Cada compilación en un contenedor nuevo. Para local y para un servidor propio con Docker. */
export function dockerRunner(image: string): Runner {
  return (code, emit) => {
    const name = `constela-build-${randomUUID()}`;
    return runProcess(code, emit, {
      command: "docker",
      args: dockerArgs(image, name),
      kill: () => void spawn("docker", ["kill", name], { stdio: "ignore" }).on("error", () => {}),
    });
  };
}

export type LocalRunnerOptions = { command?: string; args?: string[]; cwd?: string; timeoutMs?: number };

/**
 * Compila en este mismo contenedor, sin Docker: es el modo para Cloud Run, donde la plataforma aísla
 * cada instancia. Usa una sola carpeta de trabajo, así que el servidor lo combina con una compilación a la vez.
 */
export function localRunner({ command = "/usr/local/bin/compile.sh", args = ["build"], cwd = "/build", timeoutMs }: LocalRunnerOptions = {}): Runner {
  return (code, emit) =>
    runProcess(code, emit, {
      command,
      args,
      timeoutMs,
      // Grupo propio para poder detener también cargo y rustc, no solo el script.
      options: { cwd, detached: process.platform !== "win32" },
      kill: (child) => {
        try {
          if (process.platform !== "win32" && child.pid) process.kill(-child.pid, "SIGKILL");
          else child.kill("SIGKILL");
        } catch {
          child.kill("SIGKILL");
        }
      },
    });
}
