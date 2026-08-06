<!-- docs-i18n: generated translation — do not edit by hand.
     locale: ro
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:02:20.981Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <b>Română</b> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Notificări Telegram pentru fiecare implementare Cloudflare din contul tău.<br>
  Descoperă automat toate proiectele Pages și scripturile Workers, nu pierde niciodată o implementare<br>
  între sondaje și își editează propriile mesaje pe măsură ce construcțiile se finalizează. Zero dependențe.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Un worker care sondează API-ul Cloudflare pe un cron, detectează noi implementări în
**întregul cont** și le postează într-un chat Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

O implementare care ajunge ca `⚒️ building` nu trimite un al doilea mesaj când se finalizează —
worker-ul **editează originalul** la `✅ success` sau `❌ failure`.

## Start rapid

Necesită [Bun](https://bun.sh) și un cont Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Aceasta este întreaga configurare — nu există webhook-uri per-proiect de configurat. Noile proiecte sunt preluate
automat la următorul sondaj.

## Cum rămâne corect

- **Nicio implementare pierdută.** Worker-ul păstrează un cursor per-proiect în KV și parcurge
  lista de implementări până la acesta — trei implementări între două sondaje înseamnă trei
  notificări, în ordine cronologică. Dacă cursorul iese din fereastra preluată,
  anunță doar cea mai recentă în loc să ghicească.
- **Fără mesaje duplicate.** Implementările Pages sunt anunțate o singură dată; tranziția de status
  `building → success/failure` editează mesajul existent prin `editMessageText`.
- **Fără eșecuri în cascadă.** Descoperirea și verificările per-proiect rulează sub
  `Promise.allSettled` — un proiect defect raportează o eroare în rezumat și nu
  blochează niciodată restul.
- **Instalare silențioasă.** Prima dată când un proiect este văzut, cursorul său este inițializat în mod silențios —
  fără spam istoric în prima zi.

## Suprafața HTTP

| Rută | Scop |
| --- | --- |
| `GET /api/health` | Liveness. |
| `GET /api/check-deploys` | Declanșează un sondaj manual. |
| `POST /api/deploy-webhook` | Declanșează din CI pentru notificări instantanee; protejat de antetul `X-Webhook-Secret` când `DEPLOY_WEBHOOK_SECRET` este setat. |

## Configurare

Totul se află în [wrangler.jsonc](wrangler.jsonc) (anotat) — id cont, id chat,
listă de excluderi, frecvența sondajului, fusul orar/locale mesaj. Secretele (`CF_API_TOKEN`,
`BOT_TOKEN`, opțional `DEPLOY_WEBHOOK_SECRET`) trec prin `wrangler secret put`, niciodată
în fișier.

## Documentație

- [Arhitectură](docs/architecture.md) — modelul cursorului, ciclul de viață al mesajului, izolare
  la eșec și interfețele care fac totul testabil.

## De ce am construit asta

La [Ridewolf](https://ridewolf.com) o duzină de proiecte Pages și Workers sunt implementate de multe
ori pe zi, iar "a trecut cu succes construcția din dashboard?" continua să fie răspuns prin
deschiderea consolei Cloudflare. Acest worker a mutat acel răspuns în chat-ul echipei —
și pentru că descoperă proiecte în loc să fie configurat per-proiect, nu a avut
niciodată nevoie de întreținere când ceva nou a fost lansat.

## Contribuții

Contribuțiile sunt binevenite — vezi [ghidul de contribuții](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Rulează `bun test`, `bun run lint`, `bun run typecheck` înainte de un PR. Probleme de securitate:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — niciodată într-o problemă publică.

## Licență

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
