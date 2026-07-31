import { describe, expect, it } from 'bun:test';
import {
  type CheckContext,
  checkPageProject,
  excludedNames,
  runCheck,
  type StateStore,
  type TelegramClient,
} from './check';
import type { PagesDeployment } from './format';

/** In-memory fakes recording every interaction. */
function makeFakes(apiRoutes: Record<string, unknown>) {
  const sent: Array<{ id: number; text: string }> = [];
  const edited: Array<{ id: number; text: string }> = [];
  const kv = new Map<string, unknown>();
  let nextMessageId = 1;

  const telegram: TelegramClient = {
    send: async (text) => {
      const id = nextMessageId++;
      sent.push({ id, text });
      return id;
    },
    edit: async (id, text) => {
      edited.push({ id, text });
    },
  };
  const state: StateStore = {
    get: async <T>(key: string) => (kv.get(key) as T) ?? null,
    put: async (key, value) => {
      kv.set(key, value);
    },
  };
  const ctx: CheckContext = {
    accountId: 'acc',
    api: {
      get: async <T>(path: string): Promise<T> => {
        for (const [prefix, result] of Object.entries(apiRoutes)) {
          if (path.startsWith(prefix)) {
            if (result instanceof Error) throw result;
            return result as T;
          }
        }
        throw new Error(`unmocked path: ${path}`);
      },
    },
    telegram,
    state,
    excluded: new Set(),
  };
  return { ctx, sent, edited, kv };
}

function pagesDeploy(id: string, status: string): PagesDeployment {
  return { id, latest_stage: { status }, created_on: '2026-07-31T10:00:00Z' };
}

const PROJECT_PATH = '/accounts/acc/pages/projects/app/deployments';

describe('checkPageProject', () => {
  it('seeds the cursor silently on first sight', async () => {
    const { ctx, sent, kv } = makeFakes({ [PROJECT_PATH]: [pagesDeploy('d1', 'success')] });
    await checkPageProject(ctx, 'app');
    expect(sent).toEqual([]);
    expect(kv.get('pages:app')).toEqual({ deployId: 'd1', status: 'success' });
  });

  it('notifies once per new deploy and advances the cursor', async () => {
    const { ctx, sent, kv } = makeFakes({
      [PROJECT_PATH]: [pagesDeploy('d3', 'success'), pagesDeploy('d2', 'success')],
    });
    kv.set('pages:app', { deployId: 'd2', status: 'success' });

    await checkPageProject(ctx, 'app');
    expect(sent).toHaveLength(1);
    expect(sent[0]?.text).toContain('success');
    expect(kv.get('pages:app')).toMatchObject({ deployId: 'd3', messageId: 1 });

    // Second pass with no new deploys: silence.
    await checkPageProject(ctx, 'app');
    expect(sent).toHaveLength(1);
  });

  it('edits the original message when the status changes', async () => {
    const { ctx, sent, edited, kv } = makeFakes({
      [PROJECT_PATH]: [pagesDeploy('d2', 'success')],
    });
    kv.set('pages:app', { deployId: 'd2', messageId: 42, status: 'building' });

    await checkPageProject(ctx, 'app');
    expect(sent).toEqual([]); // no new message —
    expect(edited).toHaveLength(1); // — the old one was edited
    expect(edited[0]?.id).toBe(42);
    expect(edited[0]?.text).toContain('success');
    expect(kv.get('pages:app')).toMatchObject({ status: 'success' });
  });

  it('sends instead of editing when no message id was stored', async () => {
    const { ctx, sent, edited, kv } = makeFakes({
      [PROJECT_PATH]: [pagesDeploy('d2', 'failure')],
    });
    kv.set('pages:app', { deployId: 'd2', status: 'building' }); // no messageId

    await checkPageProject(ctx, 'app');
    expect(edited).toEqual([]);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.text).toContain('failure');
  });

  it('honours the legacy deploy:<project> key once', async () => {
    const { ctx, sent, kv } = makeFakes({
      [PROJECT_PATH]: [pagesDeploy('d5', 'success'), pagesDeploy('d4', 'success')],
    });
    kv.set('deploy:app', { deployId: 'd4', status: 'success' }); // pre-1.0 layout

    await checkPageProject(ctx, 'app');
    expect(sent).toHaveLength(1); // d5 announced — legacy cursor respected
    expect(kv.get('pages:app')).toMatchObject({ deployId: 'd5' });
  });

  it('announces multiple missed deploys oldest-first', async () => {
    const { ctx, sent, kv } = makeFakes({
      [PROJECT_PATH]: [
        pagesDeploy('d4', 'success'),
        pagesDeploy('d3', 'failure'),
        pagesDeploy('d2', 'success'),
      ],
    });
    kv.set('pages:app', { deployId: 'd2', status: 'success' });

    await checkPageProject(ctx, 'app');
    expect(sent).toHaveLength(2);
    expect(sent[0]?.text).toContain('❌'); // d3 (older) first
    expect(sent[1]?.text).toContain('✅'); // then d4
  });
});

describe('runCheck', () => {
  const DISCOVERY = {
    '/accounts/acc/pages/projects/app/deployments': [pagesDeploy('d1', 'success')],
    '/accounts/acc/pages/projects': [{ name: 'app' }, { name: 'skipped-app' }],
    '/accounts/acc/workers/scripts/api/deployments': { deployments: [{ id: 'w1' }] },
    '/accounts/acc/workers/scripts': [{ id: 'api' }],
  };

  it('discovers, filters exclusions, and counts both surfaces', async () => {
    const { ctx, kv } = makeFakes(DISCOVERY);
    ctx.excluded = excludedNames('Skipped-App');

    const summary = await runCheck(ctx);
    expect(summary).toEqual({ pages: 2, workers: 1, errors: [] });
    expect(kv.has('pages:app')).toBe(true);
    expect(kv.has('pages:skipped-app')).toBe(false); // excluded
    expect(kv.has('worker:api')).toBe(true);
  });

  it('isolates a failing project and keeps checking the rest', async () => {
    const { ctx, kv } = makeFakes({
      ...DISCOVERY,
      '/accounts/acc/pages/projects/app/deployments': new Error('boom'),
    });
    const summary = await runCheck(ctx);
    expect(summary.errors).toHaveLength(1);
    expect(summary.errors[0]).toContain('pages:app');
    expect(kv.has('worker:api')).toBe(true); // the worker check still ran
  });

  it('survives a whole discovery side failing', async () => {
    const { ctx } = makeFakes({
      '/accounts/acc/pages/projects': new Error('cf down'),
      '/accounts/acc/workers/scripts/api/deployments': { deployments: [{ id: 'w1' }] },
      '/accounts/acc/workers/scripts': [{ id: 'api' }],
    });
    const summary = await runCheck(ctx);
    expect(summary.pages).toBe(0);
    expect(summary.workers).toBe(1);
    expect(summary.errors[0]).toContain('Pages discovery');
  });
});

describe('excludedNames', () => {
  it('merges lists, trims, lower-cases, and drops empties', () => {
    const set = excludedNames(' Alpha, beta ', undefined, 'GAMMA,,');
    expect(set).toEqual(new Set(['alpha', 'beta', 'gamma']));
  });
});
