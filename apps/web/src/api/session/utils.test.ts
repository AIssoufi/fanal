import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildSessionResponse } from '../../test/session';
import { ApiError } from '../ApiError';
import { PROBLEM_TYPE_BASE } from '../constants';
import { RENEWAL_LOCK_NAME, RENEWAL_MARGIN_MS } from './constants';
import type { Session } from './types';
import {
  isDemoSession,
  isPasswordlessSession,
  isRenewalDue,
  isRoleRefused,
  isSameAccount,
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

describe('isDemoSession', () => {
  it('tells a session of the shared demo account', () => {
    const response = buildSessionResponse();
    const session = toSession({
      response: { ...response, user: { ...response.user, is_demo: true } },
      now: NOW,
    });

    expect(isDemoSession(session)).toBe(true);
  });

  it('tells that another account is not the demo', () => {
    expect(isDemoSession(toSession({ response: buildSessionResponse(), now: NOW }))).toBe(false);
  });

  it.each([null, undefined, {}, { user: null }, { user: {} }])(
    'tells that %j is not the demo',
    (session) => {
      expect(isDemoSession(session)).toBe(false);
    },
  );

  it.each(['true', 1, 'yes'])('takes only true as the demo, not %j', (value) => {
    expect(isDemoSession({ user: { is_demo: value as unknown as boolean } })).toBe(false);
  });
});

describe('isPasswordlessSession', () => {
  it('tells a session of an account created with Google, which has no password', () => {
    const response = buildSessionResponse();
    const session = toSession({
      response: { ...response, user: { ...response.user, has_password: false } },
      now: NOW,
    });

    expect(isPasswordlessSession(session)).toBe(true);
  });

  it('tells that an account with a password is not one', () => {
    const session = toSession({ response: buildSessionResponse(), now: NOW });

    expect(isPasswordlessSession(session)).toBe(false);
  });

  it.each([null, undefined, {}, { user: null }, { user: {} }])(
    'keeps the password for %j, which the API did not describe',
    (session) => {
      expect(isPasswordlessSession(session)).toBe(false);
    },
  );

  it.each(['false', 0, null, ''])('takes only false as no password, not %j', (value) => {
    expect(isPasswordlessSession({ user: { has_password: value as unknown as boolean } })).toBe(
      false,
    );
  });
});

describe('isSameAccount', () => {
  const response = buildSessionResponse();
  const session = toSession({ response, now: NOW });

  it('tells the same account behind two access tokens, as after a renewal', () => {
    const renewed = toSession({
      response: buildSessionResponse({ access_token: 'renewed' }),
      now: NOW + 1,
    });

    expect(isSameAccount({ session: renewed, otherSession: session })).toBe(true);
  });

  it('tells another user of the same workspace apart', () => {
    const otherUser = { ...session, user: { ...session.user, id: 'another-user' } };

    expect(isSameAccount({ session: otherUser, otherSession: session })).toBe(false);
    expect(isSameAccount({ session, otherSession: otherUser })).toBe(false);
  });

  it('tells the same user in another workspace apart', () => {
    const otherWorkspace = { ...session, workspace: { ...session.workspace, id: 'elsewhere' } };

    expect(isSameAccount({ session: otherWorkspace, otherSession: session })).toBe(false);
  });

  it.each([null, undefined, {}, { user: null }, { workspace: null }, { user: {}, workspace: {} }])(
    'never takes %j for the account of a session',
    (incomplete) => {
      expect(isSameAccount({ session: incomplete, otherSession: session })).toBe(false);
      expect(isSameAccount({ session, otherSession: incomplete })).toBe(false);
    },
  );

  it.each([null, undefined])('never takes two sessions of %j for an account', (missing) => {
    expect(isSameAccount({ session: missing, otherSession: missing })).toBe(false);
  });

  it('never takes two sessions without ids for the same account', () => {
    const anonymous = { user: { id: '' }, workspace: { id: '' } };

    expect(isSameAccount({ session: anonymous, otherSession: { ...anonymous } })).toBe(false);
    expect(isSameAccount({ session: {}, otherSession: {} })).toBe(false);
  });

  it.each([1, true, { id: 'x' }])('takes only a string for an id, not %j', (id) => {
    const odd = { user: { id: id as unknown as string }, workspace: { id: 'workspace' } };

    expect(isSameAccount({ session: odd, otherSession: { ...odd } })).toBe(false);
  });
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

/** Problem body of a role that the API refused. */
const ROLE_REFUSAL = { type: `${PROBLEM_TYPE_BASE}role-not-allowed`, status: 403 };

describe('isRoleRefused', () => {
  it('sees a 403 role-not-allowed, and leaves its body for the caller', async () => {
    const response = Response.json(ROLE_REFUSAL, { status: 403 });

    expect(await isRoleRefused(response)).toBe(true);
    expect(await response.json()).toEqual(ROLE_REFUSAL);
  });

  it.each([
    [
      'another problem of a 403',
      Response.json({ type: `${PROBLEM_TYPE_BASE}invalid-upload-url` }, { status: 403 }),
    ],
    [
      'a 403 of another API',
      Response.json({ type: 'https://example.com/role-not-allowed' }, { status: 403 }),
    ],
    ['a 403 whose type is not a text', Response.json({ type: 403 }, { status: 403 })],
    ['a 403 in text', new Response('Forbidden', { status: 403 })],
    ['a 403 without a body', new Response(null, { status: 403 })],
    ['a 403 whose body is a list', Response.json([ROLE_REFUSAL], { status: 403 })],
    ['the problem with a 401', Response.json(ROLE_REFUSAL, { status: 401 })],
    ['the problem with a 404', Response.json(ROLE_REFUSAL, { status: 404 })],
    ['a success', Response.json(ROLE_REFUSAL, { status: 200 })],
  ])('says nothing of the role for %s', async (_case, response) => {
    expect(await isRoleRefused(response)).toBe(false);
  });
});
