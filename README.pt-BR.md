# Constela

*[Español](README.md) · Português*

IDE aberto no navegador para aprender a construir na Stellar, em espanhol e português. Feito para iniciantes e para quem dá workshops na América Latina.

> Built on Stellar. By Stellar Ambassador Program.

**Experimente em [constela-ide.vercel.app](https://constela-ide.vercel.app).**

**Funciona apenas na testnet.** A mainnet está desativada de propósito: o dinheiro é de teste e não tem valor.

![Página inicial do Constela com o mapa das Américas](screenshots/landing-pt-BR.png)

![IDE do Constela com o editor e o console](screenshots/ide-pt-BR.png)

## O que inclui

- **Sem instalar nada:** conta de prática com XLM de teste em um clique, sem extensão nem frase secreta.
- **Modelos adaptados por país:** remessas, pagamentos a fornecedores, crédito em grupo e poupança rotativa, com cidade, moeda e nomes locais para Peru, México, Argentina, Colômbia, Costa Rica, Bolívia, Chile e Brasil.
- **Console que explica os erros** no idioma de cada pessoa e diz o que fazer.
- **Contratos em Rust:** comece de um modelo ou de um **Novo contrato** em branco, compila em um contêiner isolado, implanta com um formulário para o construtor e usa cada função com formulários gerados a partir do contrato.
- **Construtor de transações e explorador** para trabalhar sem escrever código.
- **Leve seu código para o GitHub:** baixe um projeto pronto para compilar e enviar, ou salve como Gist com um clique.

## Estado do projeto

Versão inicial, em desenvolvimento. Há uma instância pública em [constela-ide.vercel.app](https://constela-ide.vercel.app): a web está na Vercel e o compilador no Google Cloud Run.

| Área | Estado |
| --- | --- |
| Conta de prática, modelos, transações e explorador | Testados na testnet |
| Compilar, implantar e usar contratos | Testados na testnet localmente; na instância pública, só a compilação |
| Implantação em produção | Publicada na Vercel e no Cloud Run |
| Nomes locais da poupança rotativa | Argentina, Costa Rica e Chile usam um termo genérico até a validação |
| Mainnet | Desativada: o código não inclui nenhuma URL nem passphrase da mainnet |

## Versões da Stellar

O Constela segue o protocolo 30 da Stellar, o que a testnet e a mainnet usam hoje.

| Componente | Versão | Onde é usado |
| --- | --- | --- |
| `soroban-sdk` | 30.0.0 | Contratos em Rust e o projeto baixado |
| `stellar-cli` | 30.1.0 | Compilador (`stellar contract build`) |
| Rust | 1.100, target `wasm32v1-none` | Compilador |
| `@stellar/stellar-sdk` | 17.5.0 | Modelos JavaScript, transações e explorador |
| `@creit.tech/stellar-wallets-kit` | 2.8.0 | Conexão com carteiras |

Contratos com `soroban-sdk` 30 precisam ser compilados com `stellar-cli` 30 ou superior. Ao mudar de versão, atualize `compiler/Dockerfile`, `compiler/sandbox/Cargo.toml` e `web/src/lib/project.ts`, e rode `node scripts/test-contracts.mjs`.

## Começar localmente

Requisitos: Node.js 22.18 ou superior, pnpm 10, e Docker para compilar contratos. Se você não tem pnpm, `corepack enable` ativa a versão usada neste projeto.

```bash
pnpm install
```

```bash
pnpm dev
```

A aplicação fica em `http://localhost:3000`. Os modelos JavaScript, as transações e o explorador funcionam sem mais nada.

Para compilar contratos, construa a imagem uma vez (leva vários minutos) e inicie o compilador em outro terminal:

```bash
pnpm compiler:image
```

```bash
pnpm dev:compiler
```

## Testes

```bash
pnpm test
```

```bash
pnpm test:contracts
```

O segundo roda os testes de cada contrato dentro da imagem Docker, então precisa de `pnpm compiler:image`.

## Mais detalhes

A estrutura do repositório, o guia de implantação com todas as variáveis e o modelo de segurança estão no [README em espanhol](README.md).

## Como contribuir

Correções de idioma e de nomes locais valem tanto quanto código. Se algo não soa natural no seu país, abra uma issue.

Para propor uma mudança:

1. Abra uma issue se a mudança for grande, para conversar antes.
2. Crie sua branch e confira se `pnpm test` passa.
3. Se mudar textos, atualize `web/messages/es.json` e `web/messages/pt-BR.json`.
4. Abra um pull request explicando o que muda e por quê.

Mudanças que ativem a mainnet não são aceitas.

Para informar uma vulnerabilidade, use um [aviso privado do GitHub](../../security/advisories/new) em vez de uma issue pública.

## Licença

[MIT](LICENSE)
