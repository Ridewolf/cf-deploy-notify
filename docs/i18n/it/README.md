<!-- docs-i18n: generated translation — do not edit by hand.
     locale: it
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:03:16.542Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <b>Italiano</b> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Notifiche Telegram per ogni deploy Cloudflare nel tuo account.<br>
  Rileva automaticamente tutti i progetti Pages e gli script Workers, non perde mai un deploy<br>
  tra i sondaggi e modifica i propri messaggi man mano che le build finiscono. Zero dipendenze.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Un worker che interroga l'API di Cloudflare su un cron, individua nuovi deployment su tutto il tuo
**account intero** e li pubblica in una chat Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Un deploy che arriva come `⚒️ building` non invia un secondo messaggio quando termina —
il worker **modifica l'originale** in `✅ success` o `❌ failure`.

## Avvio rapido

Richiede [Bun](https://bun.sh) e un account Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Questo è l'intero setup — nessun webhook per progetto da configurare. I nuovi progetti vengono rilevati
automaticamente al prossimo sondaggio.

## Come rimane corretto

- **Nessun deploy perso.** Il worker mantiene un cursore per progetto in KV e percorre la
  lista dei deployment fino ad esso — tre deploy tra due sondaggi significano tre
  notifiche, in ordine cronologico. Se il cursore esce dalla finestra recuperata,
  annuncia solo l'ultimo piuttosto che indovinare.
- **Nessun messaggio duplicato.** I deploy di Pages vengono annunciati una volta; la transizione di stato
  `building → success/failure` modifica il messaggio esistente tramite `editMessageText`.
- **Nessun fallimento a cascata.** La scoperta e i controlli per progetto vengono eseguiti sotto
  `Promise.allSettled` — un progetto rotto segnala un errore nel riepilogo e non blocca mai il resto.
- **Installazione silenziosa.** La prima volta che un progetto viene visto, il suo cursore viene inizializzato silenziosamente —
  nessuno spam storico il primo giorno.

## Superficie HTTP

| Route | Scopo |
| --- | --- |
| `GET /api/health` | Liveness. |
| `GET /api/check-deploys` | Attiva un sondaggio manualmente. |
| `POST /api/deploy-webhook` | Attiva da CI per notifiche istantanee; protetto dall'intestazione `X-Webhook-Secret` quando `DEPLOY_WEBHOOK_SECRET` è impostato. |

## Configurazione

Tutto si trova in [wrangler.jsonc](wrangler.jsonc) (annotato) — id account, id chat,
lista di esclusione, frequenza dei sondaggi, fuso orario/locale dei messaggi. I segreti (`CF_API_TOKEN`,
`BOT_TOKEN`, opzionale `DEPLOY_WEBHOOK_SECRET`) passano attraverso `wrangler secret put`, mai
nel file.

## Documentazione

- [Architettura](docs/architecture.md) — il modello del cursore, il ciclo di vita dei messaggi, l'isolamento dei fallimenti,
  e le interfacce che rendono tutto testabile.

## Perché abbiamo costruito questo

In [Ridewolf](https://ridewolf.com) una dozzina di progetti Pages e Workers vengono distribuiti molte
volte al giorno, e "il build del dashboard è andato effettivamente a buon fine?" continuava a essere risposto
aprendo la console di Cloudflare. Questo worker ha spostato quella risposta nella chat del team —
e poiché scopre i progetti invece di essere configurato per progetto, non ha mai avuto bisogno di manutenzione quando qualcosa di nuovo è stato spedito.

## Contributi

Contributi benvenuti — vedi la [guida ai contributi](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Esegui `bun test`, `bun run lint`, `bun run typecheck` prima di un PR. Problemi di sicurezza:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — mai in un problema pubblico.

## Licenza

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
