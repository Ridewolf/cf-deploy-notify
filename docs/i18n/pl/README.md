<!-- docs-i18n: generated translation — do not edit by hand.
     locale: pl
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:03:58.850Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <b>Polski</b> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Powiadomienia Telegram dla każdego wdrożenia Cloudflare w Twoim koncie.<br>
  Automatycznie wykrywa wszystkie projekty Pages i skrypty Workers, nigdy nie traci wdrożenia<br>
  między zapytaniami i edytuje własne wiadomości, gdy budowy się kończą. Zero zależności.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Worker, który cyklicznie odpytuje API Cloudflare, wykrywa nowe wdrożenia w całym
**Twoim koncie** i publikuje je na czacie Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Wdrożenie, które pojawia się jako `⚒️ building`, nie wysyła drugiej wiadomości, gdy się kończy —
worker **edytuje oryginał** na `✅ success` lub `❌ failure`.

## Szybki start

Wymaga [Bun](https://bun.sh) i konta Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

To całe ustawienie — nie ma potrzeby konfigurowania webhooków dla każdego projektu. Nowe projekty są automatycznie wykrywane przy następnym zapytaniu.

## Jak to działa poprawnie

- **Brak utraconych wdrożeń.** Worker przechowuje kursor dla każdego projektu w KV i przegląda
  listę wdrożeń aż do niego — trzy wdrożenia między dwoma zapytaniami oznaczają trzy
  powiadomienia, w porządku chronologicznym. Jeśli kursor wypadnie poza pobrane
  okno, ogłasza tylko najnowsze, zamiast zgadywać.
- **Brak zduplikowanych wiadomości.** Wdrożenia Pages są ogłaszane raz; przejście statusu
  `building → success/failure` edytuje istniejącą wiadomość za pomocą `editMessageText`.
- **Brak kaskadowych awarii.** Odkrywanie i kontrole dla każdego projektu działają pod
  `Promise.allSettled` — jeden uszkodzony projekt zgłasza błąd w podsumowaniu i nigdy
  nie blokuje reszty.
- **Cicha instalacja.** Gdy projekt jest widziany po raz pierwszy, jego kursor jest inicjowany cicho —
  brak historycznego spamu w pierwszym dniu.

## Powierzchnia HTTP

| Trasa | Cel |
| --- | --- |
| `GET /api/health` | Żywotność. |
| `GET /api/check-deploys` | Ręczne wyzwolenie zapytania. |
| `POST /api/deploy-webhook` | Wyzwolenie z CI dla natychmiastowych powiadomień; chronione przez nagłówek `X-Webhook-Secret`, gdy `DEPLOY_WEBHOOK_SECRET` jest ustawione. |

## Konfiguracja

Wszystko znajduje się w [wrangler.jsonc](wrangler.jsonc) (z adnotacjami) — id konta, id czatu,
lista wykluczeń, częstotliwość zapytań, strefa czasowa/język wiadomości. Sekrety (`CF_API_TOKEN`,
`BOT_TOKEN`, opcjonalnie `DEPLOY_WEBHOOK_SECRET`) przechodzą przez `wrangler secret put`, nigdy
do pliku.

## Dokumentacja

- [Architektura](docs/architecture.md) — model kursora, cykl życia wiadomości, izolacja
  awarii i interfejsy, które sprawiają, że wszystko jest testowalne.

## Dlaczego to stworzyliśmy

W [Ridewolf](https://ridewolf.com) tuzin projektów Pages i Workers wdraża się wiele
razy dziennie, a pytanie "czy budowa dashboardu faktycznie przeszła na zielono?" było ciągle
odpowiadane przez otwieranie konsoli Cloudflare. Ten worker przeniósł tę odpowiedź do czatu zespołu —
a ponieważ wykrywa projekty zamiast być konfigurowanym dla każdego projektu, nigdy nie wymagał
konserwacji, gdy coś nowego zostało wdrożone.

## Współpraca

Wkład mile widziany — zobacz [przewodnik współpracy](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Uruchom `bun test`, `bun run lint`, `bun run typecheck` przed PR. Problemy z bezpieczeństwem:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — nigdy w publicznym zgłoszeniu.

## Licencja

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
