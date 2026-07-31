# Contributing to cf-deploy-notify

General Ridewolf contribution rules (code of conduct, PR conventions, commit style) live
in the [organization-wide guide](https://github.com/Ridewolf/.github/blob/main/CONTRIBUTING.md) —
this file covers what's specific to this repository.

## Development setup

Requires [Bun](https://bun.sh) ≥ 1.1.

```bash
git clone https://github.com/Ridewolf/cf-deploy-notify.git
cd cf-deploy-notify
bun install

bun test              # 20 tests on in-memory fakes
bun run lint          # biome check
bun run typecheck     # tsc --noEmit (strict)
bun run dev           # wrangler dev
```

## What contributions help most

- **More notification sinks** — Slack, Discord, or a generic webhook behind the same
  `TelegramClient`-shaped interface.
- **Richer Pages metadata** — build duration, deploy author, preview-branch handling.
- **Deploy-failure detail** — surfacing the failing build stage in the message.

## Conventions

- `runCheck` talks only to the three injected interfaces (`CloudflareClient`,
  `TelegramClient`, `StateStore`). Anything touching `fetch`, tokens, or KV belongs in
  `src/worker.ts` — that seam is why the engine is fully testable.
- Never lose a deploy and never announce one twice: cursor advancement and the
  status-edit path both have pinning tests. Read them before changing that logic.
- No secrets in `wrangler.jsonc` — it is a committed, annotated template.
