import { describe, expect, it } from 'bun:test';
import {
  buildPageText,
  buildWorkerText,
  escapeHtml,
  isPageFinal,
  type PagesDeployment,
  pendingSinceCursor,
} from './format';

const FMT = { timeZone: 'UTC', locale: 'en-GB' };

describe('escapeHtml', () => {
  it('escapes the four HTML-sensitive characters and stringifies nullish', () => {
    expect(escapeHtml('<b a="1">&</b>')).toBe('&lt;b a=&quot;1&quot;&gt;&amp;&lt;/b&gt;');
    expect(escapeHtml(undefined)).toBe('');
  });
});

describe('buildPageText', () => {
  const deploy: PagesDeployment = {
    id: 'd1',
    latest_stage: { status: 'success' },
    deployment_trigger: { metadata: { branch: 'main', commit_hash: 'abcdef1234567890' } },
    url: 'https://app.example.com',
    created_on: '2026-07-31T10:00:00Z',
  };

  it('renders a successful production deploy', () => {
    const text = buildPageText('my-app', deploy, FMT);
    expect(text).toContain('✅ <b>my-app</b> • Pages production');
    expect(text).toContain('Status: <b>success</b>');
    expect(text).toContain('<code>main</code> @ <code>abcdef1</code>'); // 7-char commit
    expect(text).toContain('https://app.example.com');
    expect(text).not.toContain('Updates automatically'); // final status
  });

  it('promises updates for a non-final status', () => {
    const building = { ...deploy, latest_stage: { status: 'building' } };
    const text = buildPageText('my-app', building, FMT);
    expect(text).toContain('⚒️');
    expect(text).toContain('Updates automatically');
  });

  it('escapes project names that carry markup', () => {
    expect(buildPageText('<script>', deploy, FMT)).toContain('<b>&lt;script&gt;</b>');
  });
});

describe('buildWorkerText', () => {
  it('picks the 100% version and includes the deploy message', () => {
    const text = buildWorkerText(
      'api-worker',
      {
        id: 'w1',
        versions: [
          { version_id: 'canary11', percentage: 10 },
          { version_id: 'stable22-full', percentage: 100 },
        ],
        annotations: { 'workers/message': 'hotfix rollout' },
        created_on: '2026-07-31T10:00:00Z',
      },
      FMT,
    );
    expect(text).toContain('<code>stable22</code>'); // 8-char version, the 100% one
    expect(text).toContain('📝 hotfix rollout');
  });
});

describe('isPageFinal', () => {
  it('treats success/failure/canceled/idle as terminal, building as live', () => {
    for (const status of ['success', 'failure', 'canceled', 'idle']) {
      expect(isPageFinal(status)).toBe(true);
    }
    expect(isPageFinal('building')).toBe(false);
  });
});

describe('pendingSinceCursor', () => {
  const deploys = [{ id: 'e' }, { id: 'd' }, { id: 'c' }, { id: 'b' }, { id: 'a' }]; // newest first

  it('returns deploys newer than the cursor, oldest first', () => {
    expect(pendingSinceCursor(deploys, 'c')).toEqual([{ id: 'd' }, { id: 'e' }]);
  });

  it('returns nothing when the cursor is the newest deploy', () => {
    expect(pendingSinceCursor(deploys, 'e')).toEqual([]);
  });

  it('falls back to only the newest when the cursor left the window', () => {
    expect(pendingSinceCursor(deploys, 'zz-ancient')).toEqual([{ id: 'e' }]);
  });

  it('handles an empty list', () => {
    expect(pendingSinceCursor([], 'a')).toEqual([]);
  });
});
