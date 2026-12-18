import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import es from "../../messages/es.json";
import pt from "../../messages/pt-BR.json";
import { TEMPLATES, renderTemplate } from "../templates/catalog";
import { SOURCES } from "../templates/generated";
import { ArgError, argKind, parseArg } from "./args";
import { COUNTRIES } from "./countries";
import { explainError } from "./errors";
import { safeReturn, seal, unseal } from "./github-session";
import { NETWORK } from "./network";
import { cargoToml, gistFiles, projectFiles, projectZip } from "./project";
import { buildSandboxDocument, sandboxCsp } from "./sandbox";

function keys(value: object, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, inner]) =>
    typeof inner === "object" && inner ? keys(inner, `${prefix}${key}.`) : [`${prefix}${key}`],
  );
}

describe("traducciones", () => {
  it("español y portugués tienen las mismas claves", () => {
    expect(keys(pt).sort()).toEqual(keys(es).sort());
  });

  it("cada error reconocido tiene su explicación", () => {
    const samples = ["constela_no_account", "op_underfunded", "op_no_trust", "Error(Contract, #3)", "error[E0308]: mismatched types"];
    for (const sample of samples) {
      const explained = explainError(sample);
      expect(explained).not.toBeNull();
      expect(es.errors).toHaveProperty(explained!.key);
    }
    expect(explainError("Error(Contract, #3)")?.values).toEqual({ code: "3" });
  });
});

describe("plantillas", () => {
  it("no dejan tokens sin reemplazar en ningún idioma ni país", () => {
    for (const template of TEMPLATES) {
      expect(SOURCES[template.id], template.id).toBeTruthy();
      for (const locale of ["es", "pt-BR"] as const) {
        for (const country of COUNTRIES) {
          const view = renderTemplate(template, locale, country.id);
          const context = `${template.id}/${locale}/${country.id}`;
          expect(view.code, context).not.toMatch(/\{\{\w+\}\}/);
          expect(view.name, context).not.toMatch(/\{\{\w+\}\}/);
          expect(view.description, context).not.toMatch(/\{\{\w+\}\}/);
        }
      }
    }
  });

  it("los memos caben en los 28 bytes que permite la red", () => {
    for (const template of TEMPLATES) {
      for (const locale of ["es", "pt-BR"] as const) {
        const memo = template.copy[locale].tokens.memo;
        if (memo) expect(new TextEncoder().encode(memo).length, template.id).toBeLessThanOrEqual(28);
      }
    }
  });

  it("ninguna plantilla pide pegar claves secretas", () => {
    for (const source of Object.values(SOURCES)) {
      expect(source).not.toMatch(/fromSecret|CLAVE_SECRETA|SECRET_KEY/);
    }
  });
});

describe("solo testnet", () => {
  it("la configuración de red no apunta a mainnet", () => {
    const config = JSON.stringify(NETWORK);
    expect(config).not.toMatch(/Public Global Stellar Network/);
    expect(config).not.toMatch(/horizon\.stellar\.org/);
    expect(NETWORK.horizonUrl).toContain("testnet");
  });

  it("la CSP del sandbox solo permite hosts de testnet", () => {
    const csp = sandboxCsp();
    expect(csp).toContain("connect-src https://horizon-testnet.stellar.org https://soroban-testnet.stellar.org https://friendbot.stellar.org");
    expect(csp).not.toMatch(/https:\/\/horizon\.stellar\.org/);
    expect(csp).toContain("default-src 'none'");
  });

  it("el código del usuario no puede cerrar la etiqueta script", () => {
    const html = buildSandboxDocument('console.log("</script><img>")', { sdkSource: 'var a="</script><b>"', publicKey: null });
    expect(html).not.toContain('"</script><img>');
    expect(html).not.toContain('"</script><b>');
  });
});

describe("argumentos de contratos", () => {
  it("convierte cada tipo", () => {
    expect(parseArg("u32", "7")).toBe(7);
    expect(parseArg("big", "1000")).toBe(1000n);
    expect(parseArg("big", "-5")).toBe(-5n);
    expect(parseArg("bool", "true")).toBe(true);
    expect(parseArg("vec", "GA, GB\nGC")).toEqual(["GA", "GB", "GC"]);
    expect(parseArg("vec", '["a"]')).toEqual(["a"]);
    expect(parseArg("option", "")).toBeNull();
    expect(parseArg("bytes", "0aff")).toEqual(new Uint8Array([10, 255]));
    expect(argKind("scSpecTypeI128")).toBe("big");
    expect(argKind("scSpecTypeUdt")).toBe("json");
  });

  it("rechaza valores inválidos", () => {
    expect(() => parseArg("u32", "-1")).toThrow(ArgError);
    expect(() => parseArg("big", "1.5")).toThrow(ArgError);
    expect(() => parseArg("address", "abc")).toThrow(ArgError);
    expect(() => parseArg("bool", "si")).toThrow(ArgError);
    expect(() => parseArg("json", "{")).toThrow(ArgError);
  });
});

describe("proyecto descargable", () => {
  const rust = TEMPLATES.find((item) => item.id === "hello")!;
  const js = TEMPLATES.find((item) => item.language === "javascript")!;

  it("usa el mismo Cargo.toml que el compilador", () => {
    const compiler = readFileSync(new URL("../../../compiler/sandbox/Cargo.toml", import.meta.url), "utf8");
    expect(cargoToml("constela_contract").replace(/\r\n/g, "\n")).toBe(compiler.replace(/\r\n/g, "\n"));
  });

  it("arma un proyecto de Soroban con sus pruebas", () => {
    const files = projectFiles({ template: rust, code: "// código", locale: "es", title: "Hola" });
    expect(Object.keys(files).sort()).toEqual([".gitignore", "Cargo.toml", "README.md", "src/lib.rs", "src/test.rs"]);
    expect(files["src/lib.rs"]).toContain("#[cfg(test)]\nmod test;");
    expect(files["README.md"]).toContain("hello.wasm");
  });

  it("arma un proyecto de Node que ejecuta la plantilla", () => {
    const files = projectFiles({ template: js, code: "console.log(1);", locale: "pt-BR", title: "Conta" });
    expect(JSON.parse(files["package.json"]).scripts.start).toBe("node run.js");
    expect(files["run.js"]).toContain(`./src/${js.id}.js`);
    expect(files["constela.js"]).toContain(NETWORK.horizonUrl);
    expect(files["constela.js"]).not.toMatch(/mainnet|Public Global Stellar Network/i);
  });

  it("el contrato propio se descarga como crate válido y sin pruebas de ejemplo", () => {
    const own = TEMPLATES.find((item) => item.id === "my-contract")!;
    expect(own.category).toBe("own");
    const files = projectFiles({ template: own, code: "// mío", locale: "es", title: "Mi contrato" });
    expect(files["Cargo.toml"]).toContain('name = "my_contract"');
    expect(files["README.md"]).toContain("my_contract.wasm");
    expect(files["src/test.rs"]).toBeUndefined();
  });

  it("genera un zip y archivos de Gist con nombres válidos", () => {
    const zip = projectZip({ template: rust, code: "// código", locale: "es", title: "Hola" });
    expect([zip[0], zip[1]]).toEqual([0x50, 0x4b]);
    for (const template of TEMPLATES) {
      const names = Object.keys(gistFiles({ template, code: "x", locale: "es", title: "t" }));
      for (const name of names) expect(name).toMatch(/^[A-Za-z0-9._-]{1,80}$/);
    }
  });
});

describe("sesión de GitHub", () => {
  const key = Buffer.alloc(32, 7);

  it("cifra y descifra, y rechaza cookies alteradas o con otra clave", () => {
    const sealed = seal({ token: "gho_x", login: "ana" }, key);
    expect(unseal(sealed, key)).toEqual({ token: "gho_x", login: "ana" });
    expect(unseal(sealed, Buffer.alloc(32, 8))).toBeNull();
    expect(unseal(`${sealed.slice(0, -2)}AA`, key)).toBeNull();
    expect(unseal(undefined, key)).toBeNull();
  });

  it("solo vuelve a rutas internas", () => {
    expect(safeReturn("/es/ide")).toBe("/es/ide");
    expect(safeReturn("//evil.example")).toBe("/");
    expect(safeReturn("https://evil.example")).toBe("/");
    expect(safeReturn("/\\evil.example")).toBe("/");
    expect(safeReturn(null)).toBe("/");
  });
});
