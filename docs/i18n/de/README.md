<!-- docs-i18n: generated translation — do not edit by hand.
     locale: de
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:02:33.953Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <b>Deutsch</b> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Telegram-Benachrichtigungen für jeden Cloudflare-Deploy in Ihrem Konto.<br>
  Erkennt automatisch alle Pages-Projekte und Workers-Skripte, verliert nie einen Deploy<br>
  zwischen den Abfragen und bearbeitet seine eigenen Nachrichten, sobald Builds abgeschlossen sind. Keine Abhängigkeiten.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Ein Worker, der die Cloudflare-API in einem Cron abfragt, neue Deployments in Ihrem
**gesamten Konto** erkennt und sie in einem Telegram-Chat postet:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Ein Deploy, der als `⚒️ building` ankommt, sendet keine zweite Nachricht, wenn er abgeschlossen ist —
der Worker **bearbeitet das Original**, um `✅ success` oder `❌ failure` zu erreichen.

## Schnellstart

Erfordert [Bun](https://bun.sh) und ein Cloudflare-Konto.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Das ist die gesamte Einrichtung — keine projektbezogenen Webhooks zu konfigurieren. Neue Projekte werden beim nächsten Abfragen automatisch erfasst.

## Wie es korrekt bleibt

- **Keine verlorenen Deploys.** Der Worker hält einen projektbezogenen Cursor in KV und geht die
  Deployment-Liste bis zu diesem Punkt durch — drei Deploys zwischen zwei Abfragen bedeuten drei
  Benachrichtigungen in chronologischer Reihenfolge. Wenn der Cursor aus dem abgerufenen
  Fenster fällt, wird nur das neueste angekündigt, anstatt zu raten.
- **Keine doppelten Nachrichten.** Pages-Deploys werden einmal angekündigt; der Statusübergang
  `building → success/failure` bearbeitet die bestehende Nachricht über `editMessageText`.
- **Keine Kaskadenfehler.** Erkennung und projektbezogene Prüfungen laufen unter
  `Promise.allSettled` — ein defektes Projekt meldet einen Fehler in der Zusammenfassung und blockiert nie
  den Rest.
- **Ruhige Installation.** Wenn ein Projekt zum ersten Mal gesehen wird, wird sein Cursor stillschweigend initialisiert —
  kein historischer Spam am ersten Tag.

## HTTP-Oberfläche

| Route | Zweck |
| --- | --- |
| `GET /api/health` | Liveness. |
| `GET /api/check-deploys` | Manuelles Auslösen einer Abfrage. |
| `POST /api/deploy-webhook` | Auslösen von CI für sofortige Benachrichtigungen; geschützt durch den `X-Webhook-Secret`-Header, wenn `DEPLOY_WEBHOOK_SECRET` gesetzt ist. |

## Konfiguration

Alles befindet sich in [wrangler.jsonc](wrangler.jsonc) (kommentiert) — Konto-ID, Chat-ID,
Ausschlussliste, Abfragefrequenz, Nachrichten-Zeitzone/Locale. Geheimnisse (`CF_API_TOKEN`,
`BOT_TOKEN`, optional `DEPLOY_WEBHOOK_SECRET`) gehen durch `wrangler secret put`, niemals
in die Datei.

## Dokumentation

- [Architektur](docs/architecture.md) — das Cursor-Modell, der Nachrichtenlebenszyklus, die Fehlerisolierung
  und die Schnittstellen, die alles testbar machen.

## Warum wir das gebaut haben

Bei [Ridewolf](https://ridewolf.com) werden ein Dutzend Pages-Projekte und Workers mehrmals täglich
bereitgestellt, und die Frage "Wurde das Dashboard-Build tatsächlich grün?" wurde ständig durch
Öffnen der Cloudflare-Konsole beantwortet. Dieser Worker hat diese Antwort in den Team-Chat
verlagert — und da er Projekte erkennt, anstatt pro Projekt konfiguriert zu werden, musste er
nie gewartet werden, wenn etwas Neues ausgeliefert wurde.

## Beitrag leisten

Beiträge sind willkommen — siehe den [Beitragsleitfaden](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Führen Sie `bun test`, `bun run lint`, `bun run typecheck` vor einem PR aus. Sicherheitsprobleme:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — niemals in einem öffentlichen Issue.

## Lizenz

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
