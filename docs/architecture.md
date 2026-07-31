# Architecture

How the worker turns "poll the Cloudflare API every 10 minutes" into notifications
that are complete, ordered, and never duplicated. Sources:
[`src/format.ts`](../src/format.ts) (pure formatting + cursor math),
[`src/check.ts`](../src/check.ts) (the engine), [`src/worker.ts`](../src/worker.ts)
(Cloudflare bindings). Every behaviour here is pinned by a test.

## The cursor model

For each Pages project and Workers script the worker stores a cursor in KV — the id of
the newest deployment it has already handled:

```
pages:<project>  → { deployId, messageId?, status? }
worker:<script>  → { deployId }
```

On every poll it fetches the newest 20 deployments and walks down to the cursor
(`pendingSinceCursor`):

- everything **above** the cursor is new → announced oldest-first, so a burst of
  deploys reads chronologically in the chat;
- cursor **not found** in the window (more than 20 deploys since the last poll, or
  state was lost) → only the newest is announced. One honest message beats twenty
  stale ones;
- the cursor advances after each announcement, so a crash mid-burst resumes exactly
  where it stopped rather than re-announcing.

First sight of a project seeds the cursor **silently** — installing the worker on an
account with years of history must not flood the chat.

KV entries carry a 90-day TTL: a deleted project's state simply ages out.

## The message lifecycle (Pages)

Pages deploys are long-running: they appear as `building` and finish minutes later.
The worker announces the deploy once, stores the Telegram `message_id`, and when the
status changes it **edits that message** instead of posting a new one:

```mermaid
sequenceDiagram
    participant W as Worker (cron)
    participant T as Telegram
    W->>T: sendMessage "⚒️ building…"
    Note over W: state = { deployId, messageId, status: building }
    W->>T: editMessageText "✅ success" (next poll)
    Note over W: state.status = success
```

If the stored state has no `message_id` (legacy state, or the send failed midway),
the status change falls back to a fresh message. The pre-1.0 key layout
(`deploy:<project>`) is read once and migrated transparently.

Workers deploys are instantaneous, so they get a single message and no edit cycle.

## Failure isolation

Both discovery calls and every per-project check run under `Promise.allSettled`:

- one unreachable project → an entry in `summary.errors`, everything else proceeds;
- a whole side down (Pages API erroring) → the other side still runs;
- the cron handler rethrows the aggregated errors at the end, so failed runs are
  visible in Workers observability without having suppressed any work.

## The seams

`runCheck` is written against three narrow interfaces — `CloudflareClient`,
`TelegramClient`, `StateStore` — and `src/worker.ts` is the only file that knows about
`fetch`, bot tokens, or KV. The test suite ([`src/check.test.ts`](../src/check.test.ts))
drives the whole engine with in-memory fakes: cursor advancement, message editing,
legacy-key migration, exclusion filtering, and failure isolation are all asserted
without a single network call.

## Triggering

- **Cron** (`*/10 * * * *` by default) — the steady-state path.
- **`POST /api/deploy-webhook`** — call it from CI after `wrangler deploy` for instant
  notifications; the optional `X-Webhook-Secret` header guards it.
- **`GET /api/check-deploys`** — manual kick, handy while setting up.
