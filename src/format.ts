/** Message formatting: Cloudflare deploy objects → Telegram HTML. Pure. */

export interface PagesDeployment {
  id: string;
  status?: string;
  latest_stage?: { status?: string };
  deployment_trigger?: { metadata?: { branch?: string; commit_hash?: string } };
  source?: { branch?: string; commit_hash?: string };
  url?: string;
  aliases?: string[];
  created_on?: string;
}

export interface WorkerDeployment {
  id: string;
  versions?: Array<{ version_id?: string; percentage?: number }>;
  annotations?: Record<string, string>;
  created_on?: string;
}

export interface FormatOptions {
  timeZone: string;
  locale: string;
}

export const DEFAULT_FORMAT: FormatOptions = { timeZone: 'UTC', locale: 'en-GB' };

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function formatTime(value: string | undefined, opts: FormatOptions): string {
  return new Date(value ?? Date.now()).toLocaleString(opts.locale, {
    timeZone: opts.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function pageStatus(item: PagesDeployment): string {
  return item.latest_stage?.status || item.status || 'unknown';
}

/** Terminal Pages statuses — the message stops promising updates after these. */
export function isPageFinal(status: string): boolean {
  return ['success', 'failure', 'canceled', 'idle'].includes(status);
}

export function buildPageText(
  project: string,
  item: PagesDeployment,
  opts: FormatOptions = DEFAULT_FORMAT,
): string {
  const status = pageStatus(item);
  const metadata = item.deployment_trigger?.metadata || {};
  const branch = metadata.branch || item.source?.branch || 'unknown';
  const commit = metadata.commit_hash || item.source?.commit_hash || '';
  const url = item.url || item.aliases?.[0] || '';
  const emoji = status === 'success' ? '✅' : status === 'failure' ? '❌' : '⚒️';

  return [
    `${emoji} <b>${escapeHtml(project)}</b> • Pages production`,
    '',
    `🚦 Status: <b>${escapeHtml(status)}</b>`,
    `🖖 Branch: <code>${escapeHtml(branch)}</code>${
      commit ? ` @ <code>${escapeHtml(commit.slice(0, 7))}</code>` : ''
    }`,
    url ? `🔗 URL: ${escapeHtml(url)}` : '',
    `⏱ Time: ${formatTime(item.created_on, opts)}`,
    !isPageFinal(status) ? '\n🔄 Updates automatically…' : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildWorkerText(
  script: string,
  deployment: WorkerDeployment,
  opts: FormatOptions = DEFAULT_FORMAT,
): string {
  const version =
    deployment.versions?.find((item) => item.percentage === 100) || deployment.versions?.[0];
  const message = deployment.annotations?.['workers/message'];

  return [
    `✅ <b>${escapeHtml(script)}</b> • Worker`,
    '',
    '🚦 Status: <b>deployed</b>',
    version?.version_id
      ? `📦 Version: <code>${escapeHtml(version.version_id.slice(0, 8))}</code>`
      : '',
    message ? `📝 ${escapeHtml(message)}` : '',
    `⏱ Time: ${formatTime(deployment.created_on, opts)}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Deploys newer than the stored cursor, oldest first — so notifications land
 * in chronological order. When the cursor is not found inside the fetched
 * window (too many deploys since the last poll), only the newest is returned:
 * better one honest notification than twenty stale ones.
 */
export function pendingSinceCursor<T extends { id: string }>(
  deployments: T[],
  cursorId: string | undefined,
): T[] {
  const newest = deployments[0];
  if (!newest) return [];
  const unseen: T[] = [];
  for (const deployment of deployments) {
    if (deployment.id === cursorId) break;
    unseen.push(deployment);
  }
  return unseen.length === deployments.length ? [newest] : unseen.reverse();
}
