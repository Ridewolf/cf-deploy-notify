/**
 * The polling engine, written against three narrow interfaces (Cloudflare
 * API, Telegram, state store) so every path is testable with in-memory fakes.
 * `src/worker.ts` binds the real implementations.
 */
import {
  buildPageText,
  buildWorkerText,
  DEFAULT_FORMAT,
  type FormatOptions,
  type PagesDeployment,
  pageStatus,
  pendingSinceCursor,
  type WorkerDeployment,
} from './format';

export interface CloudflareClient {
  /** GET an API path (relative to /client/v4) and return `result`. Throws on errors. */
  get<T>(path: string): Promise<T>;
}

export interface TelegramClient {
  /** Send a message; returns its Telegram message id. */
  send(text: string): Promise<number>;
  /** Edit a previously sent message in place. */
  edit(messageId: number, text: string): Promise<void>;
}

export interface StateStore {
  get<T>(key: string): Promise<T | null>;
  put(key: string, value: unknown): Promise<void>;
}

export interface CheckContext {
  accountId: string;
  api: CloudflareClient;
  telegram: TelegramClient;
  state: StateStore;
  /** Lower-cased names to skip. */
  excluded: Set<string>;
  format?: FormatOptions;
}

export interface CheckSummary {
  pages: number;
  workers: number;
  errors: string[];
}

const DEPLOYMENT_LIMIT = 20;

interface PagesState {
  deployId: string;
  messageId?: number;
  status?: string;
}

interface WorkerState {
  deployId: string;
}

export async function checkPageProject(ctx: CheckContext, project: string): Promise<void> {
  const deployments = await ctx.api.get<PagesDeployment[]>(
    `/accounts/${ctx.accountId}/pages/projects/${encodeURIComponent(project)}/deployments?env=production&per_page=${DEPLOYMENT_LIMIT}`,
  );
  const newest = deployments[0];
  if (!newest) return;

  const key = `pages:${project}`;
  // `deploy:<project>` is the pre-1.0 key layout; honoured once, then migrated.
  const legacy = await ctx.state.get<PagesState>(`deploy:${project}`);
  const stored = (await ctx.state.get<PagesState>(key)) || legacy;
  const fmt = ctx.format ?? DEFAULT_FORMAT;

  if (!stored?.deployId) {
    // First sight of this project: seed the cursor silently. Announcing the
    // entire history on install would be noise, not news.
    await ctx.state.put(key, { deployId: newest.id, status: pageStatus(newest) });
    return;
  }

  let state: PagesState = stored;
  for (const deployment of pendingSinceCursor(deployments, stored.deployId)) {
    const messageId = await ctx.telegram.send(buildPageText(project, deployment, fmt));
    state = { deployId: deployment.id, messageId, status: pageStatus(deployment) };
    await ctx.state.put(key, state);
  }

  // The newest deploy we've already announced changed status (building →
  // success/failure): edit the original message instead of posting again.
  if (newest.id === state.deployId && pageStatus(newest) !== state.status) {
    const text = buildPageText(project, newest, fmt);
    if (state.messageId) {
      await ctx.telegram.edit(state.messageId, text);
    } else {
      state.messageId = await ctx.telegram.send(text);
    }
    state.status = pageStatus(newest);
    await ctx.state.put(key, state);
  }
}

export async function checkWorkerScript(ctx: CheckContext, script: string): Promise<void> {
  const result = await ctx.api.get<{ deployments?: WorkerDeployment[] }>(
    `/accounts/${ctx.accountId}/workers/scripts/${encodeURIComponent(script)}/deployments`,
  );
  const deployments = result.deployments || [];
  const newest = deployments[0];
  if (!newest) return;

  const key = `worker:${script}`;
  const stored = await ctx.state.get<WorkerState>(key);

  if (!stored?.deployId) {
    await ctx.state.put(key, { deployId: newest.id });
    return;
  }

  const fmt = ctx.format ?? DEFAULT_FORMAT;
  for (const deployment of pendingSinceCursor(deployments, stored.deployId)) {
    await ctx.telegram.send(buildWorkerText(script, deployment, fmt));
    await ctx.state.put(key, { deployId: deployment.id });
  }
}

/**
 * One polling pass: discover every Pages project and Workers script in the
 * account, then check each. Failures are isolated — one broken project never
 * blocks the rest — and aggregated into the thrown error / summary.
 */
export async function runCheck(ctx: CheckContext): Promise<CheckSummary> {
  const errors: string[] = [];
  const [pagesResult, workersResult] = await Promise.allSettled([
    ctx.api
      .get<Array<{ name?: string }>>(`/accounts/${ctx.accountId}/pages/projects`)
      .then((projects) => projects.map((p) => p.name).filter((n): n is string => Boolean(n))),
    ctx.api
      .get<Array<{ id?: string }>>(`/accounts/${ctx.accountId}/workers/scripts`)
      .then((scripts) => scripts.map((s) => s.id).filter((n): n is string => Boolean(n))),
  ]);

  const pages = pagesResult.status === 'fulfilled' ? pagesResult.value : [];
  const workers = workersResult.status === 'fulfilled' ? workersResult.value : [];
  if (pagesResult.status === 'rejected') errors.push(`Pages discovery: ${pagesResult.reason}`);
  if (workersResult.status === 'rejected')
    errors.push(`Workers discovery: ${workersResult.reason}`);

  const targets: Array<[string, string, () => Promise<void>]> = [
    ...pages
      .filter((name) => !ctx.excluded.has(name.toLowerCase()))
      .map((name): [string, string, () => Promise<void>] => [
        'pages',
        name,
        () => checkPageProject(ctx, name),
      ]),
    ...workers
      .filter((name) => !ctx.excluded.has(name.toLowerCase()))
      .map((name): [string, string, () => Promise<void>] => [
        'worker',
        name,
        () => checkWorkerScript(ctx, name),
      ]),
  ];

  const results = await Promise.allSettled(targets.map(([, , check]) => check()));
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      const target = targets[index];
      if (target) errors.push(`${target[0]}:${target[1]}: ${result.reason}`);
    }
  });

  return { pages: pages.length, workers: workers.length, errors };
}

/** Parse the comma-separated exclusion lists into a lower-cased set. */
export function excludedNames(...lists: Array<string | undefined>): Set<string> {
  return new Set(
    lists
      .flatMap((list) => (list || '').split(','))
      .map((name) => name.trim().toLowerCase())
      .filter(Boolean),
  );
}
