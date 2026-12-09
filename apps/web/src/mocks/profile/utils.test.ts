import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from '../auth/constants';
import type { MockAccount } from '../auth/types';
import { createMockAuthState, openMockSession, toMockAccount } from '../auth/utils';
import {
  changeMockPassword,
  findAddressOwner,
  findCurrentPasswordRefusal,
  findMockCaller,
  findPasswordChangeIssues,
  findProfileUpdateIssues,
  findTimeZoneIssue,
  isKnownTimeZone,
  isMissingValue,
  toMockProfile,
  updateMockProfile,
} from './utils';

/**
 * Creates a state whose demo account has signed in once, with the access token `mock-access-1`
 * of the session `mock-session-1`.
 *
 * @returns The state and the demo account.
 */
function signedInState() {
  const state = createMockAuthState();
  const [account] = state.accounts;
  if (!account) {
    throw new Error('The demo account is missing');
  }
  openMockSession({ state, account, persistent: false });
  return { state, account };
}

/**
 * Builds a request that carries an `Authorization` header.
 *
 * @param authorization Value of the header, or `undefined` for none.
 * @returns The request.
 */
function requestWith(authorization?: string): Request {
  const headers = authorization === undefined ? undefined : { Authorization: authorization };
  return new Request('http://localhost:8000/me', { headers });
}

/**
 * Adds a second account to a state, as a sign-up would.
 *
 * @param accounts Accounts of the state.
 * @returns The new account.
 */
function addOtherAccount(accounts: MockAccount[]): MockAccount {
  const other = toMockAccount({
    name: 'Inès Morel',
    email: 'ines@atelier-morel.fr',
    password: 'Atelier2026',
    workspace_name: 'Atelier Morel',
  });
  accounts.push(other);
  return other;
}

describe('findMockCaller', () => {
  it('finds the account and the session of the access token', () => {
    const { state, account } = signedInState();

    const caller = findMockCaller({ state, request: requestWith('Bearer mock-access-1') });

    expect(caller).toEqual({ account, sessionId: 'mock-session-1' });
  });

  it.each([
    ['no header', undefined],
    ['an empty header', ''],
    ['another scheme', 'Basic mock-access-1'],
    ['a scheme without a token', 'Bearer'],
    ['two tokens', 'Bearer mock-access-1 mock-access-2'],
    ['an unknown token', 'Bearer mock-access-9'],
  ])('finds nobody with %s', (_case, authorization) => {
    const { state } = signedInState();

    expect(findMockCaller({ state, request: requestWith(authorization) })).toBeUndefined();
  });

  it('finds nobody once the account of the token is gone', () => {
    const { state } = signedInState();
    state.accounts = [];

    expect(findMockCaller({ state, request: requestWith('Bearer mock-access-1') })).toBeUndefined();
  });
});

describe('toMockProfile', () => {
  it('gives the profile with the start of the session', () => {
    const { state, account } = signedInState();
    const startedAt = state.sessions.get('mock-session-1')?.startedAt;

    expect(toMockProfile({ state, account, sessionId: 'mock-session-1' })).toEqual({
      id: DEMO_ACCOUNT.id,
      email: 'camille@maisonlumen.fr',
      name: 'Camille Roux',
      time_zone: 'Europe/Paris',
      password_changed_at: '2026-09-03T07:30:00Z',
      has_password: true,
      session_started_at: startedAt,
      is_demo: false,
    });
    expect(startedAt).toEqual(expect.any(String));
  });

  it('tells the profile of the shared demo account, which has no password', () => {
    const state = createMockAuthState();
    const visitor = state.accounts.find(({ email }) => email === 'demo@maisonlumen.fr');
    if (!visitor) {
      throw new Error('The mocks lack the demo account.');
    }

    expect(toMockProfile({ state, account: visitor, sessionId: 'mock-session-9' })).toMatchObject({
      is_demo: true,
      has_password: false,
    });
  });

  it('tells that an account created with Google has no password', () => {
    const { state, account } = signedInState();
    account.password = '';

    expect(toMockProfile({ state, account, sessionId: 'mock-session-1' }).has_password).toBe(false);
  });

  it('gives no start for a session that the mocks do not know', () => {
    const { state, account } = signedInState();

    expect(toMockProfile({ state, account, sessionId: 'mock-session-9' }).session_started_at).toBe(
      null,
    );
  });
});

describe('isKnownTimeZone', () => {
  it.each(['Europe/Paris', 'Indian/Comoro', 'America/Montreal', 'UTC'])('knows %s', (zone) => {
    expect(isKnownTimeZone(zone)).toBe(true);
  });

  it.each(['', 'Europe/Lumen', 'Paris', 'Europe/Paris '])('refuses "%s"', (zone) => {
    expect(isKnownTimeZone(zone)).toBe(false);
  });
});

describe('findTimeZoneIssue', () => {
  it('accepts a known time zone', () => {
    expect(findTimeZoneIssue('Europe/Paris')).toBeUndefined();
  });

  it('refuses an unknown or empty time zone', () => {
    expect(findTimeZoneIssue('Europe/Lumen')).toBe('unknown_time_zone');
    expect(findTimeZoneIssue('')).toBe('unknown_time_zone');
  });

  it('checks the 64 characters first', () => {
    expect(findTimeZoneIssue('x'.repeat(64))).toBe('unknown_time_zone');
    expect(findTimeZoneIssue('x'.repeat(65))).toBe('string_too_long');
  });
});

describe('findProfileUpdateIssues', () => {
  it('accepts every field, or none', () => {
    const body = { name: 'Camille Roux', email: 'c@lumen.fr', time_zone: 'Indian/Comoro' };

    expect(findProfileUpdateIssues(body)).toEqual([]);
    expect(findProfileUpdateIssues({})).toEqual([]);
  });

  it('leaves out the fields that are null', () => {
    expect(findProfileUpdateIssues({ name: null, email: null, time_zone: null })).toEqual([]);
  });

  it('reads a body that is not an object as an empty one', () => {
    expect(findProfileUpdateIssues(['Camille'])).toEqual([]);
    expect(findProfileUpdateIssues(undefined)).toEqual([]);
  });

  it('names the rule that each field breaks', () => {
    expect(findProfileUpdateIssues({ name: '  ', email: 'c@lumen', time_zone: 'Lumen' })).toEqual([
      { field: 'name', code: 'blank_name' },
      { field: 'email', code: 'incomplete_email' },
      { field: 'time_zone', code: 'unknown_time_zone' },
    ]);
  });

  it('refuses a value that is not text', () => {
    expect(findProfileUpdateIssues({ name: 42, email: true, time_zone: ['Europe/Paris'] })).toEqual(
      [
        { field: 'name', code: 'string_type' },
        { field: 'email', code: 'string_type' },
        { field: 'time_zone', code: 'string_type' },
      ],
    );
  });
});

describe('findAddressOwner', () => {
  it('finds the other account that uses the address, in any case', () => {
    const { state, account } = signedInState();
    const other = addOtherAccount(state.accounts);

    expect(findAddressOwner({ state, account, body: { email: ' Ines@Atelier-Morel.fr' } })).toBe(
      other,
    );
  });

  it('finds nobody for the address of the account itself', () => {
    const { state, account } = signedInState();

    expect(
      findAddressOwner({ state, account, body: { email: 'CAMILLE@maisonlumen.fr' } }),
    ).toBeUndefined();
  });

  it('finds nobody for a free address, or without one', () => {
    const { state, account } = signedInState();

    expect(findAddressOwner({ state, account, body: { email: 'c@lumen.fr' } })).toBeUndefined();
    expect(findAddressOwner({ state, account, body: { email: null } })).toBeUndefined();
    expect(findAddressOwner({ state, account, body: undefined })).toBeUndefined();
  });
});

describe('updateMockProfile', () => {
  it('stores the values as the API does', () => {
    const { account } = signedInState();

    updateMockProfile({
      account,
      body: { name: ' Camille Roux-Lemaire ', email: ' C@Lumen.FR ', time_zone: 'Indian/Comoro' },
    });

    expect(account).toMatchObject({
      name: 'Camille Roux-Lemaire',
      email: 'c@lumen.fr',
      timeZone: 'Indian/Comoro',
    });
  });

  it('keeps the values left out or null', () => {
    const { account } = signedInState();

    updateMockProfile({ account, body: { name: null, time_zone: undefined } });

    expect(account).toMatchObject({
      name: 'Camille Roux',
      email: 'camille@maisonlumen.fr',
      timeZone: 'Europe/Paris',
    });
  });
});

describe('findPasswordChangeIssues', () => {
  it('accepts a current password and a new one that follows the rules', () => {
    const body = { current_password: 'Lanterne2026', new_password: 'Phare2027' };

    expect(findPasswordChangeIssues(body)).toEqual([]);
  });

  it.each([
    ['left out', {}],
    ['null', { current_password: null }],
  ])('accepts a current password %s, which only the account may need', (_case, members) => {
    expect(findPasswordChangeIssues({ ...members, new_password: 'Phare2027' })).toEqual([]);
  });

  it('names the missing fields and the broken rules', () => {
    expect(findPasswordChangeIssues({})).toEqual([{ field: 'new_password', code: 'missing' }]);
    expect(findPasswordChangeIssues(null)).toEqual([{ field: 'new_password', code: 'missing' }]);
    expect(findPasswordChangeIssues({ current_password: '', new_password: 'phare2027' })).toEqual([
      { field: 'current_password', code: 'string_too_short' },
      { field: 'new_password', code: 'password_rules' },
    ]);
    expect(findPasswordChangeIssues({ current_password: 12, new_password: 'Phare2027' })).toEqual([
      { field: 'current_password', code: 'string_type' },
    ]);
  });
});

describe('isMissingValue', () => {
  it.each([
    [undefined, true],
    [null, true],
    ['', false],
    [0, false],
    [false, false],
  ])('tells whether %j is left out: %s', (value, expected) => {
    expect(isMissingValue(value)).toBe(expected);
  });
});

describe('findCurrentPasswordRefusal', () => {
  const withPassword = { password: 'Lanterne2026' };
  const withoutPassword = { password: '' };

  it('lets the right current password through', () => {
    expect(
      findCurrentPasswordRefusal({ account: withPassword, currentPassword: 'Lanterne2026' }),
    ).toBeUndefined();
  });

  it.each([
    [undefined, 'missing'],
    [null, 'missing'],
    ['lanterne2026', 'wrong_password'],
    ['', 'wrong_password'],
    [42, 'wrong_password'],
  ])('refuses %j for an account with a password: %s', (currentPassword, expected) => {
    expect(findCurrentPasswordRefusal({ account: withPassword, currentPassword })).toBe(expected);
  });

  it.each([undefined, null, 'Lanterne2026', 'any'])(
    'needs no current password from an account without one, even %j',
    (currentPassword) => {
      expect(
        findCurrentPasswordRefusal({ account: withoutPassword, currentPassword }),
      ).toBeUndefined();
    },
  );
});

describe('changeMockPassword', () => {
  it('changes the password, dated now, and closes the other sessions alone', () => {
    const { state, account } = signedInState();
    openMockSession({ state, account, persistent: true });
    const before = Date.now();

    const refusal = changeMockPassword({
      state,
      account,
      sessionId: 'mock-session-1',
      body: { current_password: 'Lanterne2026', new_password: 'Phare2027' },
    });

    expect(refusal).toBeUndefined();
    expect(account.password).toBe('Phare2027');
    expect(Date.parse(account.passwordChangedAt)).toBeGreaterThanOrEqual(before);
    expect(state.refreshTokens.get('mock-refresh-1')?.status).toBe('active');
    expect(state.refreshTokens.get('mock-refresh-2')?.status).toBe('closed');
  });

  it('leaves the sessions of other accounts open', () => {
    const { state, account } = signedInState();
    const other = addOtherAccount(state.accounts);
    openMockSession({ state, account: other, persistent: false });

    changeMockPassword({
      state,
      account,
      sessionId: 'mock-session-1',
      body: { current_password: 'Lanterne2026', new_password: 'Phare2027' },
    });

    expect(state.refreshTokens.get('mock-refresh-2')?.status).toBe('active');
  });

  it('refuses a wrong current password and changes nothing', () => {
    const { state, account } = signedInState();
    openMockSession({ state, account, persistent: true });

    const refusal = changeMockPassword({
      state,
      account,
      sessionId: 'mock-session-1',
      body: { current_password: 'lanterne2026', new_password: 'Phare2027' },
    });

    expect(refusal).toBe('wrong_password');
    expect(account.password).toBe('Lanterne2026');
    expect(account.passwordChangedAt).toBe('2026-09-03T07:30:00Z');
    expect(state.refreshTokens.get('mock-refresh-2')?.status).toBe('active');
  });

  it('refuses a missing current password of an account that has one', () => {
    const { state, account } = signedInState();

    const refusal = changeMockPassword({
      state,
      account,
      sessionId: 'mock-session-1',
      body: { new_password: 'Phare2027' },
    });

    expect(refusal).toBe('missing');
    expect(account.password).toBe('Lanterne2026');
  });

  it('chooses the first password of an account without one and closes its other sessions', () => {
    const { state, account } = signedInState();
    account.password = '';
    openMockSession({ state, account, persistent: true });

    const refusal = changeMockPassword({
      state,
      account,
      sessionId: 'mock-session-1',
      body: { new_password: 'Phare2027' },
    });

    expect(refusal).toBeUndefined();
    expect(account.password).toBe('Phare2027');
    expect(state.refreshTokens.get('mock-refresh-1')?.status).toBe('active');
    expect(state.refreshTokens.get('mock-refresh-2')?.status).toBe('closed');
  });
});
