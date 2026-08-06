<!-- docs-i18n: generated translation — do not edit by hand.
     locale: ru
     source: README.md (c6be6b9709101fb7)
     model: gpt-4o
     generated: 2026-07-31T13:02:10.851Z
     Edit README.md and re-run `docs-i18n translate` instead. -->

> 🌐 This is a generated translation. The canonical document is [README.md](../../../README.md).

<!-- docs-i18n:switcher -->
<p align="center"><sub><a href="../../../README.md">English</a> · <b>Русский</b> · <a href="../ro/README.md">Română</a> · <a href="../de/README.md">Deutsch</a> · <a href="../es/README.md">Español</a> · <a href="../fr/README.md">Français</a> · <a href="../it/README.md">Italiano</a> · <a href="../pt/README.md">Português</a> · <a href="../uk/README.md">Українська</a> · <a href="../pl/README.md">Polski</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../sv/README.md">Svenska</a> · <a href="../nl/README.md">Nederlands</a> · <a href="../el/README.md">Ελληνικά</a> · <a href="../ar/README.md">العربية</a> · <a href="../he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Уведомления в Telegram для каждого развертывания Cloudflare в вашем аккаунте.<br>
  Автоматически обнаруживает все проекты Pages и скрипты Workers, никогда не теряет развертывание<br>
  между опросами и редактирует свои собственные сообщения по мере завершения сборок. Никаких зависимостей.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

Рабочий, который опрашивает API Cloudflare по расписанию, обнаруживает новые развертывания по всему вашему
**аккаунту** и отправляет их в чат Telegram:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

Развертывание, которое приходит как `⚒️ building`, не отправляет второе сообщение, когда оно завершается —
рабочий **редактирует оригинал** на `✅ success` или `❌ failure`.

## Быстрый старт

Требуется [Bun](https://bun.sh) и аккаунт Cloudflare.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

Это вся настройка — никаких вебхуков для каждого проекта. Новые проекты автоматически подхватываются при следующем опросе.

## Как это работает корректно

- **Нет потерянных развертываний.** Рабочий хранит курсор для каждого проекта в KV и проходит по списку развертываний до него — три развертывания между двумя опросами означают три уведомления в хронологическом порядке. Если курсор выходит за пределы полученного окна, он объявляет только последнее, а не угадывает.
- **Нет дублирующих сообщений.** Развертывания Pages объявляются один раз; переход статуса `building → success/failure` редактирует существующее сообщение через `editMessageText`.
- **Нет каскадных сбоев.** Обнаружение и проверки для каждого проекта выполняются под `Promise.allSettled` — один сломанный проект сообщает об ошибке в сводке и никогда не блокирует остальные.
- **Тихая установка.** Когда проект видится впервые, его курсор инициализируется беззвучно — никакого исторического спама в первый день.

## HTTP интерфейс

| Маршрут | Назначение |
| --- | --- |
| `GET /api/health` | Живучесть. |
| `GET /api/check-deploys` | Запустить опрос вручную. |
| `POST /api/deploy-webhook` | Запуск из CI для мгновенных уведомлений; защищено заголовком `X-Webhook-Secret`, когда установлен `DEPLOY_WEBHOOK_SECRET`. |

## Конфигурация

Все находится в [wrangler.jsonc](wrangler.jsonc) (с аннотациями) — идентификатор аккаунта, идентификатор чата,
список исключений, частота опросов, часовой пояс/локаль сообщений. Секреты (`CF_API_TOKEN`,
`BOT_TOKEN`, опционально `DEPLOY_WEBHOOK_SECRET`) проходят через `wrangler secret put`, никогда
не попадают в файл.

## Документация

- [Архитектура](docs/architecture.md) — модель курсора, жизненный цикл сообщений, изоляция сбоев и интерфейсные швы, которые делают все это тестируемым.

## Почему мы это создали

В [Ridewolf](https://ridewolf.com) дюжина проектов Pages и Workers развертываются много раз в день, и вопрос "действительно ли сборка на панели управления стала зеленой?" продолжал решаться путем открытия консоли Cloudflare. Этот рабочий перенес ответ в командный чат — и поскольку он обнаруживает проекты, а не настраивается для каждого проекта, он никогда не требовал обслуживания, когда что-то новое выпускалось.

## Участие

Приветствуются вклады — смотрите [руководство по участию](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Запустите `bun test`, `bun run lint`, `bun run typecheck` перед PR. Проблемы безопасности:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — никогда в публичной проблеме.

## Лицензия

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
