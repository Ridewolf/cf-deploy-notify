<!-- docs-i18n: generated translation — do not edit by hand.
     locale: nl
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:04:29.991Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <b>Nederlands</b> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Telegram-meldingen voor elke Cloudflare-deploy in uw account.<br>
  Ontdekt automatisch alle Pages-projecten en Workers-scripts, verliest nooit een deploy<br>
  tussen polls, en bewerkt zijn eigen berichten zodra builds zijn voltooid. Geen afhankelijkheden.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Een worker die de Cloudflare API op een cron pollt, nieuwe deployments in uw
**hele account** detecteert en deze naar een Telegram-chat stuurt:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Een deploy die binnenkomt als `⚒️ building` stuurt geen tweede bericht wanneer deze voltooid is —
de worker **bewerk het origineel** naar `✅ success` of `❌ failure`.

## Snelstart

Vereist [Bun](https://bun.sh) en een Cloudflare-account.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Dat is de hele installatie — geen webhooks per project om te configureren. Nieuwe projecten worden
automatisch opgepikt bij de volgende poll.

## Hoe het correct blijft

- **Geen verloren deploys.** De worker houdt een cursor per project bij in KV en doorloopt de
  deploymentlijst tot aan die cursor — drie deploys tussen twee polls betekent drie
  meldingen, in chronologische volgorde. Als de cursor buiten het opgehaalde
  venster valt, kondigt het alleen de laatste aan in plaats van te gokken.
- **Geen dubbele berichten.** Pages-deploys worden één keer aangekondigd; de statusovergang
  `building → success/failure` bewerkt het bestaande bericht via `editMessageText`.
- **Geen cascadefouten.** Ontdekking en controles per project worden uitgevoerd onder
  `Promise.allSettled` — één gebroken project rapporteert een fout in de samenvatting en blokkeert nooit
  de rest.
- **Stille installatie.** De eerste keer dat een project wordt gezien, wordt de cursor stilletjes gezaaid —
  geen historische spam op dag één.

## HTTP-oppervlak

| Route | Doel |
| --- | --- |
| `GET /api/health` | Levensvatbaarheid. |
| `GET /api/check-deploys` | Handmatig een poll activeren. |
| `POST /api/deploy-webhook` | Activeren vanuit CI voor directe meldingen; beveiligd door de `X-Webhook-Secret` header wanneer `DEPLOY_WEBHOOK_SECRET` is ingesteld. |

## Configuratie

Alles bevindt zich in [wrangler.jsonc](wrangler.jsonc) (geannoteerd) — account-id, chat-id,
uitsluitingslijst, pollfrequentie, berichttijdzone/locale. Geheimen (`CF_API_TOKEN`,
`BOT_TOKEN`, optioneel `DEPLOY_WEBHOOK_SECRET`) gaan via `wrangler secret put`, nooit
in het bestand.

## Documentatie

- [Architectuur](docs/architecture.md) — het cursormodel, de levenscyclus van berichten, isolatie van fouten,
  en de interface-naden die het allemaal testbaar maken.

## Waarom we dit hebben gebouwd

Bij [Ridewolf](https://ridewolf.com) worden een dozijn Pages-projecten en Workers meerdere
keren per dag gedeployed, en "is het dashboard daadwerkelijk groen geworden?" werd steeds beantwoord door
het openen van de Cloudflare-console. Deze worker verplaatste dat antwoord naar de teamchat —
en omdat het projecten ontdekt in plaats van per project te worden geconfigureerd, heeft het
nooit onderhoud nodig gehad wanneer er iets nieuws werd verzonden.

## Bijdragen

Bijdragen zijn welkom — zie de [bijdragengids](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Voer `bun test`, `bun run lint`, `bun run typecheck` uit voor een PR. Beveiligingsproblemen:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — nooit in een openbaar issue.

## Licentie

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
