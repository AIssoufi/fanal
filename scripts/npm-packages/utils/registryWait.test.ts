import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  REGISTRY_REQUEST_TIMEOUT_MS,
  REGISTRY_WAIT_INTERVAL_MS,
  REGISTRY_WAIT_LIMIT_MS,
  REPOSITORY_ROOT,
} from '../constants.ts';
import { RegistryUnavailableError, waitForVersions } from './registryWait.ts';

const MINUTE_MS = 60_000;

/** Time kept in the job for its other steps, which take about a minute, in milliseconds. */
const OTHER_STEPS_MS = 5 * MINUTE_MS;

const VERSIONS = { '@fanal/tokens': '0.3.0', '@fanal/ui': '0.3.0' };

/**
 * Builds a registry that shows 0.3.0 of each package after a time, and 0.2.0 before.
 *
 * @param visibleAfterMs - Time before 0.3.0 shows, by package name.
 */
function createRegistry(visibleAfterMs: Record<string, number>) {
  const start = Date.now();
  return vi.fn((name: string) => {
    const isVisible = Date.now() - start >= (visibleAfterMs[name] ?? Infinity);
    return Promise.resolve(isVisible ? ['0.2.0', '0.3.0'] : ['0.2.0']);
  });
}

/**
 * Starts a wait with the settings of the check and follows its end.
 *
 * @param readVersions - The registry.
 */
function startWait(readVersions: (name: string) => Promise<readonly string[]>) {
  const start = Date.now();
  const onWait = vi.fn();
  const end = waitForVersions({
    versions: VERSIONS,
    readVersions,
    limitMs: REGISTRY_WAIT_LIMIT_MS,
    intervalMs: REGISTRY_WAIT_INTERVAL_MS,
    onWait,
  }).then(
    () => ({ error: undefined, elapsedMs: Date.now() - start }),
    (error: unknown) => ({ error, elapsedMs: Date.now() - start }),
  );
  return { end, onWait };
}

describe('waitForVersions', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not wait when every version is visible', async () => {
    const { end, onWait } = startWait(createRegistry({ '@fanal/tokens': 0, '@fanal/ui': 0 }));

    expect(await end).toEqual({ error: undefined, elapsedMs: 0 });
    expect(onWait).not.toHaveBeenCalled();
  });

  it('succeeds when the versions show after several minutes, one after the other', async () => {
    const registry = createRegistry({
      '@fanal/tokens': 4 * MINUTE_MS,
      '@fanal/ui': 9 * MINUTE_MS,
    });
    const { end } = startWait(registry);
    await vi.runAllTimersAsync();

    expect(await end).toEqual({ error: undefined, elapsedMs: 9 * MINUTE_MS });
  });

  it('no longer asks for a package once its version is visible', async () => {
    const registry = createRegistry({ '@fanal/tokens': 0, '@fanal/ui': MINUTE_MS });
    const { end } = startWait(registry);
    await vi.runAllTimersAsync();
    await end;

    expect(registry.mock.calls.filter(([name]) => name === '@fanal/tokens')).toHaveLength(1);
  });

  it('succeeds when the version shows at the very end of the limit', async () => {
    const { end } = startWait(
      createRegistry({ '@fanal/tokens': 0, '@fanal/ui': REGISTRY_WAIT_LIMIT_MS }),
    );
    await vi.runAllTimersAsync();

    expect((await end).error).toBeUndefined();
  });

  it('fails at the limit and names only the version that never shows', async () => {
    const { end } = startWait(createRegistry({ '@fanal/tokens': MINUTE_MS }));
    await vi.runAllTimersAsync();
    const { error, elapsedMs } = await end;

    expect(elapsedMs).toBe(REGISTRY_WAIT_LIMIT_MS);
    expect(String(error)).toContain('npm accepted the publication of @fanal/ui@0.3.0, but');
    expect(String(error)).toContain('does not show it yet');
    expect(String(error)).not.toContain('@fanal/tokens');
    expect(String(error)).not.toContain('Last failure');
  });

  it('names every version that never shows', async () => {
    const { end } = startWait(createRegistry({}));
    await vi.runAllTimersAsync();

    expect(String((await end).error)).toContain('@fanal/tokens@0.3.0 and @fanal/ui@0.3.0');
  });

  it('fails at once on an error that no wait can solve', async () => {
    const failure = new Error('The npm registry answered 403 for @fanal/ui.');
    const { end, onWait } = startWait(() => Promise.reject(failure));

    expect(await end).toEqual({ error: failure, elapsedMs: 0 });
    expect(onWait).not.toHaveBeenCalled();
  });

  it('looks again after a passing failure of the registry', async () => {
    const readVersions = vi
      .fn<(name: string) => Promise<readonly string[]>>()
      .mockRejectedValueOnce(new RegistryUnavailableError('answered 503'))
      .mockResolvedValue(['0.3.0']);
    const { end, onWait } = startWait(readVersions);
    await vi.runAllTimersAsync();

    expect(await end).toEqual({ error: undefined, elapsedMs: REGISTRY_WAIT_INTERVAL_MS });
    expect(onWait).toHaveBeenCalledExactlyOnceWith('answered 503');
  });

  it('gives the last failure of the registry when the limit is reached', async () => {
    let count = 0;
    const { end } = startWait(() => {
      count += 1;
      return count > 4
        ? Promise.resolve([])
        : Promise.reject(new RegistryUnavailableError(`failure ${String(count)}`));
    });
    await vi.runAllTimersAsync();
    const { error, elapsedMs } = await end;

    expect(elapsedMs).toBe(REGISTRY_WAIT_LIMIT_MS);
    expect(String(error)).toContain('@fanal/ui@0.3.0');
    expect(String(error)).toMatch(/Last failure of the registry: failure [34]$/);
  });
});

describe('npm job of the release workflow', () => {
  it('leaves time for the longest wait and the other steps', () => {
    const workflow = readFileSync(
      join(REPOSITORY_ROOT, '.github/workflows/release-please.yml'),
      'utf8',
    );
    const npmJob = workflow.split(/^ {2}npm:$/m)[1] ?? '';
    const timeoutMinutes = Number(/^ {4}timeout-minutes: (\d+)$/m.exec(npmJob)?.[1]);

    expect(timeoutMinutes * MINUTE_MS).toBeGreaterThanOrEqual(
      REGISTRY_WAIT_LIMIT_MS + REGISTRY_REQUEST_TIMEOUT_MS + OTHER_STEPS_MS,
    );
  });
});
