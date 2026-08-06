<!-- docs-i18n: generated translation — do not edit by hand.
     locale: sv
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:04:20.251Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <b>Svenska</b> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Telegram-meddelanden för varje Cloudflare-distribution i ditt konto.<br>
  Upptäcker automatiskt alla Pages-projekt och Workers-skript, förlorar aldrig en distribution<br>
  mellan avstämningar, och redigerar sina egna meddelanden när byggen slutförs. Inga beroenden.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

En worker som avstämmer Cloudflare API på ett cron-schema, upptäcker nya distributioner över ditt
**hela konto**, och postar dem till en Telegram-chatt:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

En distribution som anländer som `⚒️ building` spammar inte ett andra meddelande när det slutförs —
workern **redigerar det ursprungliga** till `✅ success` eller `❌ failure`.

## Snabbstart

Kräver [Bun](https://bun.sh) och ett Cloudflare-konto.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Det är hela installationen — inga webhooks per projekt att konfigurera. Nya projekt plockas
upp automatiskt vid nästa avstämning.

## Hur det förblir korrekt

- **Inga förlorade distributioner.** Workern håller en per-projekt-kursor i KV och går igenom
  distributionslistan ner till den — tre distributioner mellan två avstämningar betyder tre
  notifikationer, i kronologisk ordning. Om kursorn faller utanför det hämtade
  fönstret, meddelar den endast den senaste istället för att gissa.
- **Inga dubblettmeddelanden.** Pages-distributioner meddelas en gång; statusövergången
  `building → success/failure` redigerar det befintliga meddelandet via `editMessageText`.
- **Inga kaskadfel.** Upptäckt och per-projekt-kontroller körs under
  `Promise.allSettled` — ett trasigt projekt rapporterar ett fel i sammanfattningen och blockerar aldrig
  resten.
- **Tyst installation.** Första gången ett projekt ses, initieras dess kursor tyst —
  ingen historisk spam första dagen.

## HTTP-yta

| Route | Syfte |
| --- | --- |
| `GET /api/health` | Livstecken. |
| `GET /api/check-deploys` | Utlösa en avstämning manuellt. |
| `POST /api/deploy-webhook` | Utlösa från CI för omedelbara notifikationer; skyddad av `X-Webhook-Secret` header när `DEPLOY_WEBHOOK_SECRET` är satt. |

## Konfiguration

Allt finns i [wrangler.jsonc](wrangler.jsonc) (kommenterad) — konto-id, chatt-id,
exkluderingslista, avstämningsfrekvens, meddelandets tidszon/locale. Hemligheter (`CF_API_TOKEN`,
`BOT_TOKEN`, valfri `DEPLOY_WEBHOOK_SECRET`) går genom `wrangler secret put`, aldrig
in i filen.

## Dokumentation

- [Arkitektur](docs/architecture.md) — kursormodellen, meddelandelivscykel, felisolering,
  och gränssnitten som gör allt testbart.

## Varför vi byggde detta

På [Ridewolf](https://ridewolf.com) distribueras ett dussin Pages-projekt och Workers många
gånger om dagen, och "blev dashboard-bygget faktiskt grönt?" fortsatte att besvaras genom att
öppna Cloudflare-konsolen. Denna worker flyttade det svaret till teamchatten —
och eftersom den upptäcker projekt istället för att konfigureras per projekt, har den
aldrig behövt underhåll när något nytt skickades.

## Bidra

Bidrag välkomnas — se [bidragsguiden](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Kör `bun test`, `bun run lint`, `bun run typecheck` innan en PR. Säkerhetsproblem:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — aldrig i ett offentligt ärende.

## Licens

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
