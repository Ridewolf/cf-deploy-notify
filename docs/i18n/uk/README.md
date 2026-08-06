<!-- docs-i18n: generated translation — do not edit by hand.
     locale: uk
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:03:45.046Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <a href="../ru/README.md">Русский</a> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <b>Українська</b> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Сповіщення в Telegram для кожного розгортання Cloudflare у вашому обліковому записі.<br>
  Автоматично виявляє всі проекти Pages та скрипти Workers, ніколи не втрачає розгортання<br>
  між опитуваннями та редагує власні повідомлення, коли збірки завершуються. Нуль залежностей.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Воркер, який опитує API Cloudflare за розкладом, виявляє нові розгортання у вашому
**всьому обліковому записі** та публікує їх у чаті Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Розгортання, яке приходить як `⚒️ building`, не надсилає друге повідомлення, коли воно завершується —
воркер **редагує оригінал** на `✅ success` або `❌ failure`.

## Швидкий старт

Потрібні [Bun](https://bun.sh) та обліковий запис Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Це вся настройка — жодних вебхуків для кожного проекту. Нові проекти підхоплюються
автоматично при наступному опитуванні.

## Як це працює правильно

- **Жодних втрачених розгортань.** Воркер зберігає курсор для кожного проекту в KV і проходить
  список розгортань до нього — три розгортання між двома опитуваннями означають три
  сповіщення в хронологічному порядку. Якщо курсор виходить за межі отриманого
  вікна, він оголошує лише останнє, а не вгадує.
- **Жодних дубльованих повідомлень.** Розгортання Pages оголошуються один раз; перехід статусу
  `building → success/failure` редагує існуюче повідомлення через `editMessageText`.
- **Жодних каскадних збоїв.** Виявлення та перевірки для кожного проекту виконуються під
  `Promise.allSettled` — один зламаний проект повідомляє про помилку в підсумку і ніколи
  не блокує решту.
- **Тиха установка.** Коли проект вперше виявляється, його курсор ініціалізується безшумно —
  жодного історичного спаму в перший день.

## HTTP поверхня

| Маршрут | Призначення |
| --- | --- |
| `GET /api/health` | Живучість. |
| `GET /api/check-deploys` | Запустити опитування вручну. |
| `POST /api/deploy-webhook` | Запустити з CI для миттєвих сповіщень; захищено заголовком `X-Webhook-Secret`, коли встановлено `DEPLOY_WEBHOOK_SECRET`. |

## Конфігурація

Все знаходиться в [wrangler.jsonc](wrangler.jsonc) (з анотаціями) — ідентифікатор облікового запису, ідентифікатор чату,
список виключень, частота опитувань, часова зона/локаль повідомлень. Секрети (`CF_API_TOKEN`,
`BOT_TOKEN`, необов'язковий `DEPLOY_WEBHOOK_SECRET`) проходять через `wrangler secret put`, ніколи
не потрапляють у файл.

## Документація

- [Архітектура](docs/architecture.md) — модель курсора, життєвий цикл повідомлень, ізоляція збоїв
  та інтерфейсні шви, які роблять все це тестованим.

## Чому ми це створили

У [Ridewolf](https://ridewolf.com) десяток проектів Pages та Workers розгортаються багато
разів на день, і "чи дійсно збірка на панелі стала зеленою?" постійно відповідалося
відкриттям консолі Cloudflare. Цей воркер переніс цю відповідь у командний чат —
і оскільки він виявляє проекти замість того, щоб бути налаштованим для кожного проекту, він
ніколи не потребував обслуговування, коли щось нове виходило.

## Внесок

Внески вітаються — див. [керівництво по внесках](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Запустіть `bun test`, `bun run lint`, `bun run typecheck` перед PR. Питання безпеки:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — ніколи в публічному питанні.

## Ліцензія

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
