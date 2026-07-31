/** The Cloudflare Worker entry: real Cloudflare/Telegram/KV bindings for the
 *  engine in ./check, plus the cron trigger and the HTTP surface. */
import {
  type CheckContext,
  type CheckSummary,
  type CloudflareClient,
  excludedNames,
  runCheck,
  type StateStore,
  type TelegramClient,
} from './check';

export interface Env {
  STATE: KVNamespace;
  CF_ACCOUNT_ID: string;
  CF_API_TOKEN: string;
  BOT_TOKEN: string;
  CHAT_ID: string;
  EXCLUDED_PROJECTS?: string;
  EXCLUDED_PROJECTS_EXTRA?: string;
  DEPLOY_WEBHOOK_SECRET?: string;
  TIME_ZONE?: string;
  TIME_LOCALE?: string;
}

const CF_API = 'https://api.cloudflare.com/client/v4';
const STATE_TTL = 60 * 60 * 24 * 90; // 90 days — dead projects age out of KV

function cloudflareClient(env: Env): CloudflareClient {
  return {
    async get<T>(path: string): Promise<T> {
      const response = await fetch(`${CF_API}${path}`, {
        headers: { Authorization: `Bearer ${env.CF_API_TOKEN}` },
      });
      const payload = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        result?: T;
        errors?: Array<{ message?: string }>;
      };
      if (!response.ok || payload.success === false) {
        const message = payload.errors?.map((error) => error.message).join('; ');
        throw new Error(`Cloudflare API ${response.status}: ${message || path}`);
      }
      return payload.result as T;
    },
  };
}

async function telegramCall(
  env: Env,
  method: string,
  params: Record<string, unknown>,
): Promise<{ message_id?: number }> {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value != null) body.set(key, String(value));
  }
  const response = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST',
    body,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    result?: { message_id?: number };
    description?: string;
  };
  if (!response.ok || payload.ok !== true) {
    throw new Error(
      `Telegram ${method} ${response.status}: ${payload.description || 'unknown error'}`,
    );
  }
  return payload.result ?? {};
}

function telegramClient(env: Env): TelegramClient {
  const common = { chat_id: env.CHAT_ID, parse_mode: 'HTML', disable_web_page_preview: 'true' };
  return {
    async send(text) {
      const result = await telegramCall(env, 'sendMessage', { ...common, text });
      return result.message_id ?? 0;
    },
    async edit(messageId, text) {
      await telegramCall(env, 'editMessageText', { ...common, message_id: messageId, text });
    },
  };
}

function stateStore(env: Env): StateStore {
  return {
    get: <T>(key: string) => env.STATE.get<T>(key, 'json'),
    put: (key, value) => env.STATE.put(key, JSON.stringify(value), { expirationTtl: STATE_TTL }),
  };
}

function buildContext(env: Env): CheckContext {
  return {
    accountId: env.CF_ACCOUNT_ID,
    api: cloudflareClient(env),
    telegram: telegramClient(env),
    state: stateStore(env),
    excluded: excludedNames(env.EXCLUDED_PROJECTS, env.EXCLUDED_PROJECTS_EXTRA),
    format: { timeZone: env.TIME_ZONE || 'UTC', locale: env.TIME_LOCALE || 'en-GB' },
  };
}

async function runAndLog(env: Env): Promise<CheckSummary> {
  const summary = await runCheck(buildContext(env));
  console.log(JSON.stringify({ event: 'deployment_check', ...summary }));
  if (summary.errors.length) throw new Error(summary.errors.join(' | '));
  return summary;
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env): Promise<void> {
    await runAndLog(env);
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/health' && request.method === 'GET') {
      return Response.json({ ok: true, ts: Date.now() });
    }

    if (pathname === '/api/check-deploys' && request.method === 'GET') {
      try {
        return Response.json({ ok: true, ...(await runAndLog(env)) });
      } catch (error) {
        console.error(error);
        return Response.json({ ok: false, error: String(error) }, { status: 502 });
      }
    }

    if (pathname === '/api/deploy-webhook' && request.method === 'POST') {
      if (env.DEPLOY_WEBHOOK_SECRET) {
        const secret = request.headers.get('X-Webhook-Secret');
        if (secret !== env.DEPLOY_WEBHOOK_SECRET) {
          return new Response('Unauthorized', { status: 401 });
        }
      }
      try {
        return Response.json({ ok: true, ...(await runAndLog(env)) });
      } catch (error) {
        console.error(error);
        return Response.json({ ok: false, error: String(error) }, { status: 502 });
      }
    }

    return new Response('Not found', { status: 404 });
  },
};
