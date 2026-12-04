import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from './constants';
import {
  createMockResetLink,
  findResetCheckIssues,
  findResetConfirmIssues,
  findResetLinkAccount,
  findResetRequestIssues,
  findResetTokenIssue,
  resetMockPassword,
} from './passwordReset';
import type { MockAccount, MockAuthState } from './types';
import { createMockAuthState, openMockSession, toMockAccount } from './utils';

/** Token of 64 characters, the longest that the API reads. */
const LONGEST_TOKEN = 'a'.repeat(64);

/**
 * Creates a state and gives its demo account.
 *
 * @returns The state and the account of Camille Roux.
 */
function demoState(): { state: MockAuthState; account: MockAccount } {
  const state = createMockAuthState();
  const [account] = state.accounts;
  if (!account) {
    throw new Error('The mocks start without the demo account');
  }
  return { state, account };
}

describe('findResetTokenIssue', () => {
  it('accepts a token of 1 to 64 characters', () => {
    expect(findResetTokenIssue('x')).toBeUndefined();
    expect(findResetTokenIssue(LONGEST_TOKEN)).toBeUndefined();
  });

  it('refuses an empty token', () => {
    expect(findResetTokenIssue('')).toBe('string_too_short');
  });

  it('refuses a token of 65 characters', () => {
    expect(findResetTokenIssue(`${LONGEST_TOKEN}a`)).toBe('string_too_long');
  });

  it('counts an emoji as one character, as Python does', () => {
    expect(findResetTokenIssue('🔑'.repeat(64))).toBeUndefined();
  });
});

describe('findResetRequestIssues', () => {
  it('accepts a complete address', () => {
    expect(findResetRequestIssues({ email: 'camille@maisonlumen.fr' })).toEqual([]);
  });

  it('refuses an incomplete address', () => {
    expect(findResetRequestIssues({ email: 'camille@maisonlumen' })).toEqual([
      { field: 'email', code: 'incomplete_email' },
    ]);
  });

  it('refuses an address over 320 characters before checking its shape', () => {
    expect(findResetRequestIssues({ email: 'a'.repeat(321) })).toEqual([
      { field: 'email', code: 'string_too_long' },
    ]);
  });

  it.each([
    [undefined, 'missing'],
    [null, 'missing'],
    [{}, 'missing'],
    [{ email: 42 }, 'string_type'],
    [['camille@maisonlumen.fr'], 'missing'],
  ])('refuses the body %j', (body, code) => {
    expect(findResetRequestIssues(body)).toEqual([{ field: 'email', code }]);
  });
});

describe('findResetCheckIssues', () => {
  it('accepts a token', () => {
    expect(findResetCheckIssues({ token: 'mock-reset-1' })).toEqual([]);
  });

  it.each([
    [{}, 'missing'],
    [{ token: '' }, 'string_too_short'],
    [{ token: `${LONGEST_TOKEN}a` }, 'string_too_long'],
    [{ token: 1 }, 'string_type'],
  ])('refuses the body %j', (body, code) => {
    expect(findResetCheckIssues(body)).toEqual([{ field: 'token', code }]);
  });
});

describe('findResetConfirmIssues', () => {
  it('accepts a token and a password that follows the rules', () => {
    expect(findResetConfirmIssues({ token: 'mock-reset-1', password: 'Phare2027' })).toEqual([]);
  });

  it('refuses a password that breaks a rule', () => {
    expect(findResetConfirmIssues({ token: 'mock-reset-1', password: 'phare2027' })).toEqual([
      { field: 'password', code: 'password_rules' },
    ]);
  });

  it('lists the token and the password when both are wrong', () => {
    expect(findResetConfirmIssues({ token: '', password: 'Phare27' })).toEqual([
      { field: 'token', code: 'string_too_short' },
      { field: 'password', code: 'string_too_short' },
    ]);
  });

  it('refuses a body that is not an object', () => {
    expect(findResetConfirmIssues('Phare2027')).toEqual([
      { field: 'token', code: 'missing' },
      { field: 'password', code: 'missing' },
    ]);
  });
});

describe('createMockResetLink', () => {
  it('replaces the link that the demo account starts with', () => {
    const { state, account } = demoState();

    createMockResetLink({ state, account });

    expect(state.resetLinks.get('mock-reset-demo')?.status).toBe('replaced');
  });

  it('hands out a numbered token that works', () => {
    const { state, account } = demoState();

    const token = createMockResetLink({ state, account });

    expect(token).toBe('mock-reset-1');
    expect(state.resetLinks.get(token)).toEqual({ accountId: account.id, status: 'active' });
  });

  it('replaces the links of the account that still work', () => {
    const { state, account } = demoState();
    const first = createMockResetLink({ state, account });

    const second = createMockResetLink({ state, account });

    expect(state.resetLinks.get(first)?.status).toBe('replaced');
    expect(state.resetLinks.get(second)?.status).toBe('active');
  });

  it('leaves the links of another account working', () => {
    const { state, account } = demoState();
    const other = toMockAccount({
      name: 'Inès Morel',
      email: 'ines@atelier-morel.fr',
      password: 'Atelier2026',
      workspace_name: 'Atelier Morel',
    });
    state.accounts.push(other);
    const otherToken = createMockResetLink({ state, account: other });

    createMockResetLink({ state, account });

    expect(state.resetLinks.get(otherToken)?.status).toBe('active');
  });

  it('keeps a used link used', () => {
    const { state, account } = demoState();
    const used = createMockResetLink({ state, account });
    resetMockPassword({ state, token: used, password: 'Phare2027' });

    createMockResetLink({ state, account });

    expect(state.resetLinks.get(used)?.status).toBe('used');
  });
});

describe('findResetLinkAccount', () => {
  it('finds the demo account by the link it starts with', () => {
    const { state, account } = demoState();

    expect(findResetLinkAccount({ state, token: 'mock-reset-demo' })).toBe(account);
  });

  it('finds the account of a link that works', () => {
    const { state, account } = demoState();
    const token = createMockResetLink({ state, account });

    expect(findResetLinkAccount({ state, token })).toBe(account);
  });

  it.each(['', 'mock-reset-9', 'constructor'])('finds nothing for the token "%s"', (token) => {
    const { state } = demoState();

    expect(findResetLinkAccount({ state, token })).toBeUndefined();
  });

  it('finds nothing for a replaced link', () => {
    const { state, account } = demoState();
    const token = createMockResetLink({ state, account });
    createMockResetLink({ state, account });

    expect(findResetLinkAccount({ state, token })).toBeUndefined();
  });

  it('finds nothing for the link of a deleted account', () => {
    const { state, account } = demoState();
    const token = createMockResetLink({ state, account });
    state.accounts = [];

    expect(findResetLinkAccount({ state, token })).toBeUndefined();
  });
});

describe('resetMockPassword', () => {
  it('changes the password, and the link serves once', () => {
    const { state, account } = demoState();
    const token = createMockResetLink({ state, account });

    const isReset = resetMockPassword({ state, token, password: 'Phare2027' });
    const isResetAgain = resetMockPassword({ state, token, password: 'Phare2028' });

    expect(isReset).toBe(true);
    expect(isResetAgain).toBe(false);
    expect(account.password).toBe('Phare2027');
    expect(state.resetLinks.get(token)?.status).toBe('used');
  });

  it('dates the new password from now', () => {
    const { state, account } = demoState();
    const token = createMockResetLink({ state, account });
    const before = Date.now();

    resetMockPassword({ state, token, password: 'Phare2027' });

    expect(Date.parse(account.passwordChangedAt)).toBeGreaterThanOrEqual(before);
  });

  it('closes every session of the account', () => {
    const { state, account } = demoState();
    openMockSession({ state, account, persistent: true });
    openMockSession({ state, account, persistent: false });
    const token = createMockResetLink({ state, account });

    resetMockPassword({ state, token, password: 'Phare2027' });

    expect([...state.refreshTokens.values()].map(({ status }) => status)).toEqual([
      'closed',
      'closed',
    ]);
  });

  it('refuses an unknown link and changes nothing', () => {
    const { state, account } = demoState();

    const isReset = resetMockPassword({ state, token: 'mock-reset-1', password: 'Phare2027' });

    expect(isReset).toBe(false);
    expect(account.password).toBe(DEMO_ACCOUNT.password);
    expect(account.passwordChangedAt).toBe(DEMO_ACCOUNT.passwordChangedAt);
  });
});
