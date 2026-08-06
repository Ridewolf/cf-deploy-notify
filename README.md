<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
    <img src="docs/logo-dark.png" alt="Ridewolf" width="260">
  </picture>
  <h1>cf-deploy-notify</h1>
  <p>Telegram notifications for every Cloudflare deploy in your account.<br>
  Auto-discovers all Pages projects and Workers scripts, never loses a deploy<br>
  between polls, and edits its own messages as builds finish. Zero dependencies.</p>
</div>

<p align="center">
  <a href="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ridewolf/cf-deploy-notify/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Cloudflare%20Workers-f38020">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

---

<!-- docs-i18n:switcher -->
<p align="center"><sub><b>English</b> · <a href="docs/i18n/ru/README.md">Русский</a> · <a href="docs/i18n/ro/README.md">Română</a> · <a href="docs/i18n/de/README.md">Deutsch</a> · <a href="docs/i18n/es/README.md">Español</a> · <a href="docs/i18n/fr/README.md">Français</a> · <a href="docs/i18n/it/README.md">Italiano</a> · <a href="docs/i18n/pt/README.md">Português</a> · <a href="docs/i18n/uk/README.md">Українська</a> · <a href="docs/i18n/pl/README.md">Polski</a> · <a href="docs/i18n/tr/README.md">Türkçe</a> · <a href="docs/i18n/sv/README.md">Svenska</a> · <a href="docs/i18n/nl/README.md">Nederlands</a> · <a href="docs/i18n/el/README.md">Ελληνικά</a> · <a href="docs/i18n/ar/README.md">العربية</a> · <a href="docs/i18n/he/README.md">עברית</a></sub></p>
<!-- /docs-i18n:switcher -->

A worker that polls the Cloudflare API on a cron, spots new deployments across your
**whole account**, and posts them to a Telegram chat:

```
✅ my-app • Pages production

🚦 Status: success
🖖 Branch: main @ abcdef1
🔗 URL: https://my-app.pages.dev
⏱ Time: 31/07/2026, 10:04
```

A deploy that arrives as `⚒️ building` doesn't spam a second message when it finishes —
the worker **edits the original** to `✅ success` or `❌ failure`.

## Quickstart

Requires [Bun](https://bun.sh) and a Cloudflare account.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify && bun install

wrangler kv namespace create STATE       # paste the id into wrangler.jsonc
# edit wrangler.jsonc: CF_ACCOUNT_ID, CHAT_ID
wrangler secret put CF_API_TOKEN         # Pages:Read + Workers Scripts:Read
wrangler secret put BOT_TOKEN            # from @BotFather
bun run deploy
```

That's the whole setup — no per-project webhooks to configure. New projects are picked
up automatically on the next poll.

## How it stays correct

- **No lost deploys.** The worker keeps a per-project cursor in KV and walks the
  deployment list down to it — three deploys between two polls means three
  notifications, in chronological order. If the cursor falls out of the fetched
  window, it announces only the latest rather than guessing.
- **No duplicate messages.** Pages deploys are announced once; the status transition
  `building → success/failure` edits the existing message via `editMessageText`.
- **No cascade failures.** Discovery and per-project checks run under
  `Promise.allSettled` — one broken project reports an error in the summary and never
  blocks the rest.
- **Quiet install.** The first time a project is seen its cursor is seeded silently —
  no historical spam on day one.

## HTTP surface

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Liveness. |
| `GET /api/check-deploys` | Trigger a poll manually. |
| `POST /api/deploy-webhook` | Trigger from CI for instant notifications; guarded by the `X-Webhook-Secret` header when `DEPLOY_WEBHOOK_SECRET` is set. |

## Configuration

Everything lives in [wrangler.jsonc](wrangler.jsonc) (annotated) — account id, chat id,
exclusion list, poll cadence, message time zone/locale. Secrets (`CF_API_TOKEN`,
`BOT_TOKEN`, optional `DEPLOY_WEBHOOK_SECRET`) go through `wrangler secret put`, never
into the file.

## Documentation

- [Architecture](docs/architecture.md) — the cursor model, message lifecycle, failure
  isolation, and the interface seams that make it all testable.

## Why we built this

At [Ridewolf](https://ridewolf.com) a dozen Pages projects and Workers deploy many
times a day, and "did the dashboard build actually go green?" kept being answered by
opening the Cloudflare console. This worker moved that answer into the team chat —
and because it discovers projects instead of being configured per-project, it has
never needed maintenance when something new shipped.

## Contributing

Contributions welcome — see the [contributing guide](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md).
Run `bun test`, `bun run lint`, `bun run typecheck` before a PR. Security issues:
[SECURITY.md](https://github.com/Ridewolf/.github/blob/main/SECURITY.md) — never in a public issue.

## License

[MIT](LICENSE) © [Ridewolf](https://ridewolf.com)
