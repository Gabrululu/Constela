# Imágenes del compilador de Constela.
#   sandbox: solo compila. El servidor abre un contenedor nuevo por compilación (pnpm compiler:image).
#   service: el servidor y el compilador juntos, sin Docker, para Cloud Run (pnpm compiler:service).

# --- sandbox ---------------------------------------------------------------------------------
# Corre sin red: todas las dependencias se resuelven aquí, al construirla.
FROM rust:1.100-slim-bookworm AS sandbox

ARG STELLAR_CLI_VERSION=30.1.0
ARG STELLAR_CLI_SHA256=3b63e324c205273d06bced9a629b8b797b39bd160c75badfc261cebf0fcba67b

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl libdbus-1-3 libudev1 \
  && rm -rf /var/lib/apt/lists/*

RUN rustup target add wasm32v1-none

RUN curl -fsSL -o /tmp/stellar.tgz \
    "https://github.com/stellar/stellar-cli/releases/download/v${STELLAR_CLI_VERSION}/stellar-cli-${STELLAR_CLI_VERSION}-x86_64-unknown-linux-gnu.tar.gz" \
  && echo "${STELLAR_CLI_SHA256}  /tmp/stellar.tgz" | sha256sum -c - \
  && tar -xzf /tmp/stellar.tgz -C /usr/local/bin stellar \
  && rm /tmp/stellar.tgz

RUN useradd --create-home --uid 1000 builder
WORKDIR /build
COPY sandbox/Cargo.toml ./
COPY sandbox/warmup.rs src/lib.rs
COPY sandbox/compile.sh /usr/local/bin/compile.sh
RUN chmod 0755 /usr/local/bin/compile.sh && chown -R builder:builder /build

USER builder
ENV STELLAR_NO_UPDATE_CHECK=1

# Compila dependencias por adelantado: builds rápidos y sin acceso a crates.io durante la ejecución.
RUN stellar contract build && cargo test

ENV CARGO_NET_OFFLINE=true
ENTRYPOINT ["/usr/local/bin/compile.sh"]

# --- service ---------------------------------------------------------------------------------
# Cloud Run no permite Docker dentro del contenedor: aquí el servidor llama a compile.sh directamente
# y la plataforma aísla cada instancia. Solo compila: nunca ejecuta el código ni sus pruebas.
FROM node:24.21.0-bookworm-slim AS node

FROM sandbox AS service
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY package.json /app/package.json
COPY src /app/src

ENV RUNNER=local \
    PORT=8080 \
    NODE_ENV=production
EXPOSE 8080
ENTRYPOINT ["node", "/app/src/server.ts"]
