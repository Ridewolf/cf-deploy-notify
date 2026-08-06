<!-- docs-i18n: generated translation — do not edit by hand.
     locale: es
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:02:42.908Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <b>Español</b> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Notificaciones de Telegram para cada despliegue de Cloudflare en tu cuenta.<br>
  Descubre automáticamente todos los proyectos de Pages y scripts de Workers, nunca pierde un despliegue<br>
  entre sondeos, y edita sus propios mensajes a medida que las compilaciones terminan. Cero dependencias.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Un worker que sondea la API de Cloudflare en un cron, detecta nuevos despliegues en tu
**cuenta completa**, y los publica en un chat de Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Un despliegue que llega como `⚒️ building` no envía un segundo mensaje cuando termina —
el worker **edita el original** a `✅ success` o `❌ failure`.

## Inicio rápido

Requiere [Bun](https://bun.sh) y una cuenta de Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Esa es toda la configuración — no hay webhooks por proyecto para configurar. Los nuevos proyectos se detectan automáticamente en el siguiente sondeo.

## Cómo se mantiene correcto

- **No se pierden despliegues.** El worker mantiene un cursor por proyecto en KV y recorre la
  lista de despliegues hasta él — tres despliegues entre dos sondeos significan tres
  notificaciones, en orden cronológico. Si el cursor se sale de la ventana obtenida,
  anuncia solo el último en lugar de adivinar.
- **No hay mensajes duplicados.** Los despliegues de Pages se anuncian una vez; la transición de estado
  `building → success/failure` edita el mensaje existente a través de `editMessageText`.
- **No hay fallos en cascada.** El descubrimiento y las verificaciones por proyecto se ejecutan bajo
  `Promise.allSettled` — un proyecto roto informa un error en el resumen y nunca
  bloquea al resto.
- **Instalación silenciosa.** La primera vez que se ve un proyecto, su cursor se inicializa silenciosamente —
  no hay spam histórico el primer día.

## Superficie HTTP

| Ruta | Propósito |
| --- | --- |
| `GET /api/health` | Vivacidad. |
| `GET /api/check-deploys` | Activar un sondeo manualmente. |
| `POST /api/deploy-webhook` | Activar desde CI para notificaciones instantáneas; protegido por el encabezado `X-Webhook-Secret` cuando `DEPLOY_WEBHOOK_SECRET` está configurado. |

## Configuración

Todo se encuentra en [wrangler.jsonc](wrangler.jsonc) (anotado) — id de cuenta, id de chat,
lista de exclusión, cadencia de sondeo, zona horaria/locale del mensaje. Los secretos (`CF_API_TOKEN`,
`BOT_TOKEN`, opcional `DEPLOY_WEBHOOK_SECRET`) pasan por `wrangler secret put`, nunca
dentro del archivo.

## Documentación

- [Arquitectura](docs/architecture.md) — el modelo de cursor, ciclo de vida del mensaje, aislamiento de fallos,
  y las interfaces que lo hacen todo comprobable.

## Por qué construimos esto

En [Ridewolf](https://ridewolf.com) una docena de proyectos de Pages y Workers se despliegan muchas
veces al día, y "¿realmente se completó correctamente la compilación del panel?" seguía siendo respondido
abriendo la consola de Cloudflare. Este worker trasladó esa respuesta al chat del equipo —
y porque descubre proyectos en lugar de configurarse por proyecto, nunca ha necesitado mantenimiento cuando algo nuevo se lanzó.

## Contribuciones

Contribuciones bienvenidas — consulta la [guía de contribución](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Ejecuta `bun test`, `bun run lint`, `bun run typecheck` antes de un PR. Problemas de seguridad:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — nunca en un problema público.

## Licencia

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
