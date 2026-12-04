import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildSessionResponse } from '../../test/session';
import { ApiError } from '../ApiError';
import { RENEWAL_LOCK_NAME, RENEWAL_MARGIN_MS } from './constants';
import type { Session } from './types';
import {
  isRenewalDue,
  isSessionRefused,
  readLockManager,
  runWithRenewalLock,
  toSession,
  withAccessToken,
} from './utils';

/** Current time of the tests, in milliseconds since 1970. */
const NOW = Date.UTC(2026, 11, 3, 8);

/**
 * Builds a session whose token expires after a delay.
 *
 * @param expiresInMs Milliseconds before the token expires, negative when it has.
 * @returns The session.
 */
function sessionExpiringIn(expiresInMs: number): Session {
  return {
    ...toSession({ response: buildSessionResponse(), now: NOW }),
    expiresAt: NOW + expiresInMs,
  };
}

/**
 * Builds a fake lock manager that runs each task at once and records the lock it took.
 *
 * @returns The fake and the names of the locks taken.
 */
function createFakeLocks() {
  const names: string[] = [];
  const request = vi.fn((name: string, task: () => Promise<unknown>) => {
    names.push(name);
    return task();
  });
  return { locks: { request } as unknown as LockManager, names, request };
}

describe('toSession', () => {
  it('keeps the token, the user and the workspace, and dates the expiry', () => {
    const response = buildSessionResponse({ access_token: 'abc', expires_in: 900 });

    expect(toSession({ response, now: NOW })).toEqual({
      accessToken: 'abc',
      expiresAt: NOW + 900_000,
      user: response.user,
      workspace: response.workspace,
      remember: false,
    });
  });

  it.each([true, false])('keeps the choice to stay signed in (%j)', (remember) => {
    expect(toSession({ response: buildSessionResponse(), now: NOW, remember }).remember).toBe(
      remember,
    );
  });

  it.each([0, -60, Number.NaN, Number.POSITIVE_INFINITY])(
    'makes a token of lifetime %d expire at once',
    (lifetime) => {
      const response = buildSessionResponse({ expires_in: lifetime });

      expect(toSession({ response, now: NOW }).expiresAt).toBe(NOW);
    },
  );
});

describe('isRenewalDue', () => {
  it('keeps a token that expires in more than a minute', () => {
    expect(isRenewalDue({ session: sessionExpiringIn(RENEWAL_MARGIN_MS + 1), now: NOW })).toBe(
      false,
    );
  });

  it.each([RENEWAL_MARGIN_MS, 1, 0, -1])('renews a token that expires in %d ms', (delay) => {
    expect(isRenewalDue({ session: sessionExpiringIn(delay), now: NOW })).toBe(true);
  });

  it('renews a token whose expiry is not a number', () => {
    const session = { ...sessionExpiringIn(0), expiresAt: Number.NaN };

    expect(isRenewalDue({ session, now: NOW })).toBe(true);
  });
});

describe('withAccessToken', () => {
  it('puts the token in the Authorization header', () => {
    const request = new Request('http://localhost:8000/posts');

    withAccessToken({ request, session: sessionExpiringIn(1000) });

    expect(request.headers.get('Authorization')).toBe('Bearer test-access-token');
  });

  it('leaves a request without session as it is', () => {
    const request = new Request('http://localhost:8000/health');

    expect(withAccessToken({ request, session: null })).toBe(request);
    expect(request.headers.has('Authorization')).toBe(false);
  });
});

describe('isSessionRefused', () => {
  it('sees a 401 of the API as a refused session', () => {
    expect(isSessionRefused(new ApiError({ status: 401 }))).toBe(true);
  });

  it.each([
    ['a server error', new ApiError({ status: 503 })],
    ['a forbidden access', new ApiError({ status: 403 })],
    ['a lost network', new TypeError('Failed to fetch')],
    ['nothing', undefined],
  ])('says nothing of the session after %s', (_case, error) => {
    expect(isSessionRefused(error)).toBe(false);
  });
});

describe('readLockManager', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'locks');
  });

  it('finds no locks in jsdom', () => {
    expect(readLockManager()).toBeUndefined();
  });

  it('gives the locks of the browser', () => {
    const { locks } = createFakeLocks();
    Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });

    expect(readLockManager()).toBe(locks);
  });

  it.each([null, {}, { request: 'no' }])('ignores locks shaped as %j', (value) => {
    Object.defineProperty(navigator, 'locks', { configurable: true, value });

    expect(readLockManager()).toBeUndefined();
  });
});

describe('runWithRenewalLock', () => {
  it('runs the task under the renewal lock', async () => {
    const { locks, names } = createFakeLocks();

    await expect(runWithRenewalLock({ task: () => Promise.resolve(7), locks })).resolves.toBe(7);
    expect(names).toEqual([RENEWAL_LOCK_NAME]);
  });

  it('runs the task at once without locks', async () => {
    const task = vi.fn(() => Promise.resolve('done'));

    await expect(runWithRenewalLock({ task })).resolves.toBe('done');
    expect(task).toHaveBeenCalledOnce();
  });

  it('gives back the failure of the task', async () => {
    const { locks } = createFakeLocks();
    const failure = new TypeError('Failed to fetch');

    await expect(runWithRenewalLock({ task: () => Promise.reject(failure), locks })).rejects.toBe(
      failure,
    );
  });
});
