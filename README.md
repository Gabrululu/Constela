# Constela

*Español · [Português](README.pt-BR.md)*

IDE abierto en el navegador para aprender a construir en Stellar, en español y portugués. Pensado para principiantes y para quienes dan talleres en Latinoamérica.

> Built on Stellar. By Stellar Ambassador Program.

**Pruébalo en [constela-ide.vercel.app](https://constela-ide.vercel.app).**

**Solo funciona en testnet.** Mainnet está desactivada a propósito: el dinero es de prueba y no tiene valor.

![Página de inicio de Constela con el mapa de América](screenshots/landing-es.png)

![IDE de Constela con el editor y la consola](screenshots/ide-es.png)

## Qué incluye

- **Sin instalar nada:** cuenta de práctica con XLM de prueba en un clic, sin extensión ni frase secreta.
- **Plantillas adaptadas por país:** remesas, pagos a proveedores, crédito grupal y ahorro rotativo, con ciudad, moneda y nombres locales para Perú, México, Argentina, Colombia, Costa Rica, Bolivia, Chile y Brasil.
- **Consola que explica los errores** en el idioma de cada persona y dice qué hacer.
- **Contratos en Rust:** parte de una plantilla o de **Nuevo contrato** en blanco, compila en un contenedor aislado, despliega con un formulario para el constructor y usa cada función con formularios generados desde el contrato.
- **Constructor de transacciones y explorador** para trabajar sin escribir código.
- **Lleva tu código a GitHub:** descarga un proyecto listo para compilar y subir, o guárdalo como Gist con un clic.

## Estado del proyecto

Versión inicial, en desarrollo. Hay una instancia pública en [constela-ide.vercel.app](https://constela-ide.vercel.app): la web está en Vercel y el compilador en Google Cloud Run.

| Área | Estado |
| --- | --- |
| Cuenta de práctica, plantillas, transacciones y explorador | Probados en testnet |
| Compilar, desplegar y usar contratos | Probados en testnet en local; en la instancia pública, solo la compilación |
| Despliegue en producción | Publicado en Vercel y Cloud Run |
| Nombres locales del ahorro rotativo | Argentina, Costa Rica y Chile usan un término genérico hasta validarlo |
| Mainnet | Desactivada: el código no incluye ninguna URL ni passphrase de mainnet |

## Versiones de Stellar

Constela sigue el protocolo 30 de Stellar, el que usan hoy testnet y mainnet.

| Componente | Versión | Dónde se usa |
| --- | --- | --- |
| `soroban-sdk` | 30.0.0 | Contratos en Rust y el proyecto que se descarga |
| `stellar-cli` | 30.1.0 | Compilador (`stellar contract build`) |
| Rust | 1.100, target `wasm32v1-none` | Compilador |
| `@stellar/stellar-sdk` | 17.5.0 | Plantillas JavaScript, transacciones y explorador |
| `@creit.tech/stellar-wallets-kit` | 2.8.0 | Conexión con wallets |

Los contratos con `soroban-sdk` 30 deben compilarse con `stellar-cli` 30 o superior. Al cambiar de versión, actualiza `compiler/Dockerfile`, `compiler/sandbox/Cargo.toml` y `web/src/lib/project.ts`, y corre `node scripts/test-contracts.mjs`.

## Empezar en local

Requisitos: Node.js 22.18 o superior, pnpm 10, y Docker para compilar contratos. Si no tienes pnpm, `corepack enable` activa la versión que usa este proyecto.

```bash
pnpm install
```

```bash
pnpm dev
```

La aplicación queda en `http://localhost:3000`. Las plantillas JavaScript, las transacciones y el explorador funcionan sin nada más.

Para compilar contratos, construye la imagen una vez (tarda varios minutos) y levanta el compilador en otra terminal:

```bash
pnpm compiler:image
```

```bash
pnpm dev:compiler
```

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `web/` | Aplicación Next.js: landing, IDE y traducciones en `web/messages/` |
| `compiler/` | Servicio de compilación y sus imágenes de Docker |
| `templates/` | Plantillas JavaScript y contratos con sus pruebas |
| `scripts/` | Generación de plantillas y pruebas de contratos |

## Pruebas

```bash
pnpm test
```

```bash
pnpm test:contracts
```

La segunda corre las pruebas de cada contrato dentro de la imagen de Docker, así que necesita `pnpm compiler:image`.

## Despliegue

Son dos servicios: la aplicación web y el compilador. La instancia pública usa Vercel para la web y Cloud Run para el compilador.

### Aplicación web

Corre en cualquier servicio con Node.js que admita Next.js:

```bash
pnpm build
```

```bash
pnpm --filter web start
```

| Variable | Para qué sirve | Valor por defecto |
| --- | --- | --- |
| `NEXT_PUBLIC_COMPILER_URL` | URL pública del compilador | `http://localhost:8787` |
| `NEXT_PUBLIC_SITE_URL` | URL pública de la aplicación, sin barra final. Sin ella, la imagen de vista previa no carga al compartir el enlace. | `http://localhost:3000` |

Ambas se fijan al construir: si cambian, hay que volver a ejecutar `pnpm build`.

#### Guardar como Gist (opcional)

Sin estas variables, el IDE solo ofrece descargar el proyecto. Con ellas aparece **Guardar como Gist**:

1. En GitHub, ve a Settings → Developer settings → OAuth Apps → New OAuth App.
2. En **Authorization callback URL** pon `https://tu-web.com/api/github/callback`. Para probar en local, crea otra app con `http://localhost:3000/api/github/callback`.
3. Copia el Client ID, genera un Client Secret y define las variables en tu hosting (en Vercel, Settings → Environment Variables):

| Variable | Para qué sirve |
| --- | --- |
| `GITHUB_CLIENT_ID` | Client ID de la OAuth App |
| `GITHUB_CLIENT_SECRET` | Client Secret de la OAuth App. Nunca va al navegador. |
| `SESSION_SECRET` | Al menos 32 caracteres aleatorios para cifrar la sesión. Genera uno con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |

Constela solo pide el permiso `gist`: no puede ver ni cambiar repositorios. El token queda cifrado en una cookie `httpOnly` que el código del navegador no puede leer, dura 8 horas y se revoca en GitHub al desconectarse.

### Compilador

Hay dos formas de desplegarlo. Las dos salen de [`compiler/Dockerfile`](compiler/Dockerfile).

| | Cloud Run (recomendada) | Servidor propio con Docker |
| --- | --- | --- |
| Costo con uso ocasional | Cerca de $0: solo cobra mientras compila | Fijo, aunque no se use |
| Imagen | `pnpm compiler:service` | `pnpm compiler:image` |
| Aislamiento | Cloud Run aísla cada instancia; compila una vez a la vez | Un contenedor nuevo, sin red, por compilación |

En ambos casos el compilador solo compila: nunca ejecuta el contrato ni sus pruebas.

#### Cloud Run

Necesitas un proyecto de Google Cloud con facturación activa y [gcloud](https://cloud.google.com/sdk/docs/install). Cambia `PROYECTO` por el ID de tu proyecto y `https://tu-web.com` por la URL de la web.

1. Construye la imagen. La primera vez tarda varios minutos:

   ```bash
   pnpm compiler:service
   ```

2. Crea un repositorio de imágenes y súbela:

   ```bash
   gcloud artifacts repositories create constela --repository-format=docker --location=us-central1
   ```

   ```bash
   gcloud auth configure-docker us-central1-docker.pkg.dev
   ```

   ```bash
   docker tag constela/compiler:30.1.0 us-central1-docker.pkg.dev/PROYECTO/constela/compiler:30.1.0
   ```

   ```bash
   docker push us-central1-docker.pkg.dev/PROYECTO/constela/compiler:30.1.0
   ```

3. Despliega el servicio:

   ```bash
   gcloud run deploy constela-compiler \
     --image us-central1-docker.pkg.dev/PROYECTO/constela/compiler:30.1.0 \
     --region us-central1 --execution-environment gen2 \
     --cpu 2 --memory 2Gi --concurrency 1 \
     --min-instances 0 --max-instances 4 --timeout 180 \
     --allow-unauthenticated \
     --set-env-vars ALLOWED_ORIGINS=https://tu-web.com,TRUST_PROXY=1
   ```

4. Copia la URL que muestra al terminar en `NEXT_PUBLIC_COMPILER_URL` de la web y vuelve a construir la web.

Por qué esos valores:

- `--concurrency 1`: cada instancia compila un contrato a la vez, porque comparte una carpeta de trabajo.
- `--min-instances 0`: se apaga cuando nadie compila y deja de cobrar. Tras días sin uso, la primera compilación tarda más mientras arranca. Antes de un taller, compila un contrato para despertarlo.
- `--max-instances 4`: es el tope de gasto. Aunque alguien abuse del servicio, nunca corren más de cuatro instancias, o sea cuatro compilaciones a la vez. Súbelo si un taller grande se queda esperando.
- `TRUST_PROXY=1`: Cloud Run añade la IP real al final de `X-Forwarded-For`, y el límite por minuto la usa.

Crea también una alerta de presupuesto en Facturación → Presupuestos y alertas. Ten en cuenta que avisa, pero no detiene el servicio.

#### Servidor propio con Docker

En la máquina:

```bash
pnpm compiler:image
```

```bash
pnpm --filter compiler start
```

Antes de abrirlo a Internet:

- Ponlo detrás de un proxy con TLS, con `TRUST_PROXY=1`, y usa `GET /health` para vigilarlo.
- Dale a la máquina memoria y CPU para `MAX_CONCURRENT`: cada contenedor puede usar hasta 1 GB y 1 CPU.
- No expongas el socket de Docker. El servicio rechaza las peticiones sin `Origin` o con un origen que no esté en `ALLOWED_ORIGINS`. Quien falsifique la cabecera aún puede llamarlo, y para eso están los límites por IP y de compilaciones simultáneas.

#### Variables

| Variable | Para qué sirve | Valor por defecto |
| --- | --- | --- |
| `ALLOWED_ORIGINS` | Orígenes que pueden usarlo, separados por comas. Pon aquí la URL de la web. | `http://localhost:3000` |
| `TRUST_PROXY` | Cuántos proxies propios hay delante (Cloud Run: `1`). El límite por IP usa la dirección que añadió el último, que el cliente no puede falsificar. | `0` |
| `RATE_PER_MINUTE` | Compilaciones por minuto para cada IP | `60` |
| `RUNNER` | `local` compila en el mismo contenedor, sin Docker. Ya viene puesto en la imagen de Cloud Run. | `docker` |
| `PORT` | Puerto del servicio | `8787` (`8080` en la imagen de Cloud Run) |
| `SANDBOX_IMAGE` | Imagen que usa el modo `docker` | `constela/soroban-sandbox:30.1.0` |
| `MAX_CONCURRENT` | Compilaciones simultáneas en modo `docker`. En modo `local` siempre es 1. | `4` |
| `MAX_QUEUED` | Compilaciones en espera | `20` |

Si pasas más de un origen en `gcloud --set-env-vars`, la coma choca con el separador de gcloud. Cambia el separador así: `--set-env-vars "^;^ALLOWED_ORIGINS=https://a.com,https://b.com;TRUST_PROXY=1"`.

## Modelo de seguridad

- **El código de cada persona corre en un iframe aislado** (`sandbox="allow-scripts"`), con origen opaco y una CSP que solo permite conectarse a Horizon, Soroban RPC y Friendbot de testnet. No puede leer la clave de práctica: para firmar, le pide la firma a la página principal.
- **La cuenta de práctica vive en `localStorage`.** Es cómodo para un taller, pero no es seguro para dinero real, y por eso solo existe en testnet.
- **El compilador solo compila, nunca ejecuta el contrato.** El `Cargo.toml` y las dependencias son fijos, y cada compilación tiene límite de tiempo y tamaño. Con Docker, cada compilación corre en un contenedor nuevo sin red ni volúmenes. En Cloud Run, la plataforma aísla cada instancia y esta compila un contrato a la vez, con un usuario sin privilegios.

Si encuentras una vulnerabilidad, avisa por un [aviso privado de GitHub](../../security/advisories/new) en lugar de abrir un issue público.

## Cómo contribuir

Las correcciones de idioma y de nombres locales son igual de valiosas que el código. Si algo no suena natural en tu país, abre un issue.

Para proponer un cambio:

1. Abre un issue si el cambio es grande, para conversarlo antes.
2. Crea tu rama y comprueba que `pnpm test` pasa.
3. Si cambias textos, actualízalos en `web/messages/es.json` y `web/messages/pt-BR.json`.
4. Abre un pull request explicando qué cambia y por qué.

No se aceptan cambios que activen mainnet.

### Agregar una plantilla

1. Crea el archivo en `templates/js/` o la carpeta en `templates/contracts/` (`lib.rs` y `test.rs`).
2. Regístrala en `web/src/templates/catalog.ts`, con su texto en `es` y `pt-BR`.
3. Corre `pnpm test`. Las pruebas revisan que no queden tokens `{{...}}` sin reemplazar en ningún idioma ni país.

Los nombres locales del ahorro rotativo están en `web/src/lib/countries.ts`.

## Licencia

[MIT](LICENSE)
