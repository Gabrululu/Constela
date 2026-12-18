import { strToU8, zipSync } from "fflate";
import type { Template } from "@/templates/catalog";
import { TESTS } from "@/templates/generated";
import type { AppLocale } from "./countries";
import { NETWORK } from "./network";

/** Igual que compiler/sandbox/Cargo.toml (una prueba lo revisa), con el nombre del contrato. */
export function cargoToml(name: string): string {
  return `[package]
name = "${name}"
version = "0.1.0"
edition = "2021"
publish = false

[lib]
crate-type = ["cdylib", "rlib"]
doctest = false

[dependencies]
soroban-sdk = "=30.0.0"

[dev-dependencies]
soroban-sdk = { version = "=30.0.0", features = ["testutils"] }

[profile.release]
opt-level = "z"
overflow-checks = true
debug = 0
strip = "symbols"
debug-assertions = false
panic = "abort"
codegen-units = 1
lto = true
`;
}

const GITIGNORE_RUST = "target/\n.soroban/\n.stellar/\n";
const GITIGNORE_JS = "node_modules/\n.env\n";

/** Reemplaza en Node lo que el IDE ofrece como `constela` dentro del navegador. */
const CONSTELA_SHIM = `// Lo mismo que el objeto \`constela\` del IDE, pero para Node. Solo usa testnet.
import * as StellarSdk from "@stellar/stellar-sdk";

const NETWORK = {
  passphrase: "${NETWORK.passphrase}",
  horizonUrl: "${NETWORK.horizonUrl}",
  friendbotUrl: "${NETWORK.friendbotUrl}",
  explorerUrl: "${NETWORK.explorerUrl}",
};

const horizon = new StellarSdk.Horizon.Server(NETWORK.horizonUrl);

function keypair() {
  const secret = process.env.STELLAR_SECRET;
  if (!secret) throw new Error("Define STELLAR_SECRET con la clave secreta de una cuenta de testnet.");
  return StellarSdk.Keypair.fromSecret(secret);
}

async function fund(publicKey) {
  const response = await fetch(NETWORK.friendbotUrl + "?addr=" + encodeURIComponent(publicKey));
  if (!response.ok) throw new Error("friendbot_failed " + response.status);
}

export const constela = Object.freeze({
  horizon,
  networkPassphrase: NETWORK.passphrase,
  explorer: Object.freeze({
    account: (id) => NETWORK.explorerUrl + "/account/" + id,
    tx: (hash) => NETWORK.explorerUrl + "/tx/" + hash,
  }),
  publicKey: () => keypair().publicKey(),
  fund,
  async newFundedAccount() {
    const pair = StellarSdk.Keypair.random();
    await fund(pair.publicKey());
    return pair;
  },
  async sign(transaction) {
    transaction.sign(keypair());
    return transaction.toXDR();
  },
  async submit(transaction) {
    transaction.sign(keypair());
    return horizon.submitTransaction(transaction);
  },
});
`;

const GITHUB_ES = `
## Subirlo a GitHub

1. Crea un repositorio vacío en https://github.com/new
2. En esta carpeta:

\`\`\`bash
git init
git add .
git commit -m "Primer commit"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git push -u origin main
\`\`\`
`;

const GITHUB_PT = `
## Enviar para o GitHub

1. Crie um repositório vazio em https://github.com/new
2. Nesta pasta:

\`\`\`bash
git init
git add .
git commit -m "Primeiro commit"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/SEU_REPO.git
git push -u origin main
\`\`\`
`;

const README = {
  es: {
    rust: (name: string, title: string) => `# ${title}

Contrato de Soroban creado con [Constela](https://constela-ide.vercel.app). Funciona en **testnet**.

## Requisitos

- [Rust](https://www.rust-lang.org/tools/install) con el target \`wasm32v1-none\`: \`rustup target add wasm32v1-none\`
- [Stellar CLI](https://developers.stellar.org/docs/tools/cli/install-cli)

## Probar y compilar

\`\`\`bash
cargo test
\`\`\`

\`\`\`bash
stellar contract build
\`\`\`

El contrato queda en \`target/wasm32v1-none/release/${name}.wasm\`.

## Desplegar en testnet

\`\`\`bash
stellar keys generate alice --network testnet --fund
\`\`\`

\`\`\`bash
stellar contract deploy --wasm target/wasm32v1-none/release/${name}.wasm --source alice --network testnet
\`\`\`

Si el contrato tiene constructor, agrega sus argumentos al final: \`-- --nombre valor\`.
${GITHUB_ES}`,
    js: (file: string, title: string) => `# ${title}

Ejemplo de Stellar creado con [Constela](https://constela-ide.vercel.app). Funciona en **testnet**.

## Ejecutar

Necesitas [Node.js](https://nodejs.org) 20 o superior.

\`\`\`bash
pnpm install
\`\`\`

\`\`\`bash
pnpm start
\`\`\`

Si no usas pnpm, \`npm install\` y \`npm start\` también sirven.

El código está en \`src/${file}\`. Algunos ejemplos firman con tu cuenta: define \`STELLAR_SECRET\` con la clave secreta (S…) de una **cuenta de testnet**. Nunca uses aquí una clave con dinero real.
${GITHUB_ES}`,
  },
  "pt-BR": {
    rust: (name: string, title: string) => `# ${title}

Contrato Soroban criado com o [Constela](https://constela-ide.vercel.app). Funciona na **testnet**.

## Requisitos

- [Rust](https://www.rust-lang.org/tools/install) com o target \`wasm32v1-none\`: \`rustup target add wasm32v1-none\`
- [Stellar CLI](https://developers.stellar.org/docs/tools/cli/install-cli)

## Testar e compilar

\`\`\`bash
cargo test
\`\`\`

\`\`\`bash
stellar contract build
\`\`\`

O contrato fica em \`target/wasm32v1-none/release/${name}.wasm\`.

## Implantar na testnet

\`\`\`bash
stellar keys generate alice --network testnet --fund
\`\`\`

\`\`\`bash
stellar contract deploy --wasm target/wasm32v1-none/release/${name}.wasm --source alice --network testnet
\`\`\`

Se o contrato tiver construtor, adicione os argumentos no final: \`-- --nome valor\`.
${GITHUB_PT}`,
    js: (file: string, title: string) => `# ${title}

Exemplo Stellar criado com o [Constela](https://constela-ide.vercel.app). Funciona na **testnet**.

## Executar

Você precisa do [Node.js](https://nodejs.org) 20 ou superior.

\`\`\`bash
pnpm install
\`\`\`

\`\`\`bash
pnpm start
\`\`\`

Se não usa pnpm, \`npm install\` e \`npm start\` também funcionam.

O código está em \`src/${file}\`. Alguns exemplos assinam com a sua conta: defina \`STELLAR_SECRET\` com a chave secreta (S…) de uma **conta da testnet**. Nunca use aqui uma chave com dinheiro real.
${GITHUB_PT}`,
  },
};

export type ProjectInput = { template: Template; code: string; locale: AppLocale; title: string };

/** Nombre de crate válido a partir del id de la plantilla. */
function crateName(id: string): string {
  return id.toLowerCase().replace(/[^a-z0-9_]/g, "_");
}

/** Archivos del proyecto, con rutas relativas a la carpeta raíz. */
export function projectFiles({ template, code, locale, title }: ProjectInput): Record<string, string> {
  if (template.language === "rust") {
    const name = crateName(template.id);
    const tests = TESTS[template.id];
    const lib = tests ? `${code.trimEnd()}\n\n#[cfg(test)]\nmod test;\n` : code;
    return {
      "Cargo.toml": cargoToml(name),
      "src/lib.rs": lib,
      ...(tests ? { "src/test.rs": tests } : {}),
      ".gitignore": GITIGNORE_RUST,
      "README.md": README[locale].rust(name, title),
    };
  }
  const file = `${template.id}.js`;
  return {
    "package.json": `${JSON.stringify(
      {
        name: template.id,
        version: "0.1.0",
        private: true,
        type: "module",
        scripts: { start: "node run.js" },
        dependencies: { "@stellar/stellar-sdk": "^17.5.0" },
        engines: { node: ">=20" },
      },
      null,
      2,
    )}\n`,
    "run.js": `import * as StellarSdk from "@stellar/stellar-sdk";\nimport { constela } from "./constela.js";\n\nglobalThis.StellarSdk = StellarSdk;\nglobalThis.constela = constela;\n\nawait import("./src/${file}");\n`,
    "constela.js": CONSTELA_SHIM,
    [`src/${file}`]: code,
    ".gitignore": GITIGNORE_JS,
    "README.md": README[locale].js(file, title),
  };
}

/** Zip con todo dentro de una carpeta con el nombre de la plantilla. */
export function projectZip(input: ProjectInput): Uint8Array {
  const files = projectFiles(input);
  const entries = Object.fromEntries(Object.entries(files).map(([path, text]) => [`${input.template.id}/${path}`, strToU8(text)]));
  return zipSync(entries, { level: 9 });
}

const GIST_README: Record<AppLocale, (title: string) => string> = {
  es: (title) =>
    `# ${title}\n\nCreado con [Constela](https://constela-ide.vercel.app), en **testnet**. Ábrelo en Constela o descarga el proyecto completo desde el editor para compilarlo y probarlo en tu computadora.\n`,
  "pt-BR": (title) =>
    `# ${title}\n\nCriado com o [Constela](https://constela-ide.vercel.app), na **testnet**. Abra no Constela ou baixe o projeto completo pelo editor para compilar e testar no seu computador.\n`,
};

/** Un Gist no admite carpetas: lleva el archivo de la plantilla y un README corto. */
export function gistFiles({ template, code, locale, title }: ProjectInput): Record<string, string> {
  const file = template.language === "rust" ? "lib.rs" : `${template.id}.js`;
  return { [file]: code, "README.md": GIST_README[locale](title) };
}
