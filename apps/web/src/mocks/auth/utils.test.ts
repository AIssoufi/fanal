import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from './constants';
import { mockAuthState, resetMockAuth } from './state';
import {
  closeMockSession,
  createMockAuthState,
  findLoginIssues,
  findMockAccount,
  findSignupIssues,
  normalizeEmail,
  openMockSession,
  readBodyMembers,
  renewMockSession,
  toMockAccount,
} from './utils';

/** Valid body of a sign-up. */
const VALID_SIGNUP = {
  name: 'Inès Morel',
  email: 'ines@atelier-morel.fr',
  password: 'Atelier2026',
  workspace_name: 'Atelier Morel',
};

/**
 * Creates a state whose demo account has signed in once.
 *
 * @returns The state, with the cookie `mock-refresh-1`.
 */
function signedInState() {
  const state = createMockAuthState();
  const [account] = state.accounts;
  if (account) {
    openMockSession({ state, account, persistent: false });
  }
  return state;
}

describe('createMockAuthState', () => {
  it('starts with the demo account alone, its password reset link, and no cookie', () => {
    const state = createMockAuthState();

    expect(state.accounts.map((account) => account.email)).toEqual([DEMO_ACCOUNT.email]);
    expect(state.refreshTokens.size).toBe(0);
    expect([...state.resetLinks]).toEqual([
      ['mock-reset-demo', { accountId: DEMO_ACCOUNT.id, status: 'active' }],
    ]);
    expect(state.cookie).toBeUndefined();
  });

  it('gives a new copy each time', () => {
    const [account] = createMockAuthState().accounts;
    if (account) {
      account.workspace.name = 'Changed';
    }

    expect(createMockAuthState().accounts[0]?.workspace.name).toBe('Maison Lumen');
  });
});

describe('resetMockAuth', () => {
  it('forgets the accounts, the links and the cookie of the tests', () => {
    mockAuthState.accounts.push({ ...toMockAccount(VALID_SIGNUP) });
    mockAuthState.resetLinks.set('mock-reset-9', { accountId: DEMO_ACCOUNT.id, status: 'active' });
    mockAuthState.cookie = 'mock-refresh-9';

    resetMockAuth();

    expect(mockAuthState.accounts).toHaveLength(1);
    expect([...mockAuthState.resetLinks.keys()]).toEqual(['mock-reset-demo']);
    expect(mockAuthState.cookie).toBeUndefined();
  });
});

describe('readBodyMembers', () => {
  it('gives the members of an object', () => {
    expect(readBodyMembers({ email: 'a' })).toEqual({ email: 'a' });
  });

  it.each([undefined, null, 'text', 42, ['email']])('gives nothing for %j', (body) => {
    expect(readBodyMembers(body)).toEqual({});
  });
});

describe('findSignupIssues', () => {
  it('accepts a valid sign-up', () => {
    expect(findSignupIssues(VALID_SIGNUP)).toEqual([]);
  });

  it('names a missing or non-text field as Pydantic does', () => {
    expect(findSignupIssues({ ...VALID_SIGNUP, name: undefined, password: 12 })).toEqual([
      { field: 'name', code: 'missing' },
      { field: 'password', code: 'string_type' },
    ]);
  });

  it('names every field of a body that is not an object', () => {
    expect(findSignupIssues(null).map((issue) => issue.code)).toEqual([
      'missing',
      'missing',
      'missing',
      'missing',
    ]);
  });

  it('names the rule of each field', () => {
    const body = {
      name: '',
      email: 'x'.repeat(321),
      password: 'a'.repeat(257),
      workspace_name: ' ',
    };

    expect(findSignupIssues(body)).toEqual([
      { field: 'name', code: 'string_too_short' },
      { field: 'email', code: 'string_too_long' },
      { field: 'password', code: 'string_too_long' },
      { field: 'workspace_name', code: 'blank_name' },
    ]);
  });
});

describe('findLoginIssues', () => {
  it('accepts an incomplete address, which the API only fails to find', () => {
    expect(findLoginIssues({ email: 'camille', password: 'x' })).toEqual([]);
  });

  it('accepts an address of 320 characters, not 321', () => {
    expect(findLoginIssues({ email: 'a'.repeat(320), password: 'x' })).toEqual([]);
    expect(findLoginIssues({ email: 'a'.repeat(321), password: 'x' })).toEqual([
      { field: 'email', code: 'string_too_long' },
    ]);
  });

  it('refuses an empty password', () => {
    expect(findLoginIssues({ email: 'a', password: '' })).toEqual([
      { field: 'password', code: 'string_too_short' },
    ]);
  });
});

describe('normalizeEmail', () => {
  it('drops the blanks and the capitals', () => {
    expect(normalizeEmail(' Camille@MaisonLumen.FR\n')).toBe('camille@maisonlumen.fr');
  });
});

describe('toMockAccount', () => {
  it('builds the account as the API stores it', () => {
    const account = toMockAccount({
      ...VALID_SIGNUP,
      name: ' Inès Morel ',
      email: ' Ines@Atelier-Morel.FR ',
    });

    expect(account).toMatchObject({
      email: 'ines@atelier-morel.fr',
      name: 'Inès Morel',
      password: 'Atelier2026',
      workspace: { name: 'Atelier Morel', role: 'admin' },
    });
    expect(account.id).not.toBe(account.workspace.id);
  });

  it('reads the missing members as empty texts', () => {
    expect(toMockAccount(undefined)).toMatchObject({ email: '', name: '', password: '' });
  });
});

describe('findMockAccount', () => {
  it('finds an account by its address in any case', () => {
    const state = createMockAuthState();

    expect(findMockAccount({ state, email: ' CAMILLE@maisonlumen.fr' })?.name).toBe('Camille Roux');
  });

  it('checks the password when one is given', () => {
    const state = createMockAuthState();

    expect(findMockAccount({ state, email: DEMO_ACCOUNT.email, password: 'Lanterne2026' })).toBe(
      state.accounts[0],
    );
    expect(
      findMockAccount({ state, email: DEMO_ACCOUNT.email, password: 'lanterne2026' }),
    ).toBeUndefined();
  });

  it('finds no account for an unknown address', () => {
    expect(findMockAccount({ state: createMockAuthState(), email: 'x@y.fr' })).toBeUndefined();
  });
});

describe('openMockSession', () => {
  it('puts a new refresh token in the cookie and answers the session', () => {
    const state = createMockAuthState();
    const [account] = state.accounts;
    if (!account) {
      throw new Error('The demo account is missing');
    }

    const session = openMockSession({ state, account, persistent: true });

    expect(session).toEqual({
      access_token: 'mock-access-1',
      token_type: 'bearer',
      expires_in: 900,
      user: { id: account.id, email: account.email, name: account.name },
      workspace: account.workspace,
    });
    expect(state.cookie).toBe('mock-refresh-1');
    expect(state.refreshTokens.get('mock-refresh-1')).toEqual({
      accountId: account.id,
      persistent: true,
      status: 'active',
    });
  });
});

describe('renewMockSession', () => {
  it('replaces an active token and keeps its lifetime', () => {
    const state = signedInState();
    const token = state.refreshTokens.get('mock-refresh-1');
    if (token) {
      token.persistent = true;
    }

    expect(renewMockSession(state)?.access_token).toBe('mock-access-2');
    expect(token?.status).toBe('replaced');
    expect(state.refreshTokens.get('mock-refresh-2')?.persistent).toBe(true);
  });

  it('closes every session of the user when a replaced token comes back', () => {
    const state = signedInState();
    renewMockSession(state);
    state.cookie = 'mock-refresh-1';

    expect(renewMockSession(state)).toBeUndefined();
    expect(state.refreshTokens.get('mock-refresh-2')?.status).toBe('closed');
    expect(state.cookie).toBeUndefined();
  });

  it.each([
    ['no cookie', undefined],
    ['an unknown token', 'forged'],
  ])('refuses %s', (_case, cookie) => {
    const state = signedInState();
    state.cookie = cookie;

    expect(renewMockSession(state)).toBeUndefined();
    expect(state.refreshTokens.get('mock-refresh-1')?.status).toBe('active');
  });

  it('refuses a closed token', () => {
    const state = signedInState();
    closeMockSession(state);
    state.cookie = 'mock-refresh-1';

    expect(renewMockSession(state)).toBeUndefined();
  });

  it('refuses the token of an account that no longer exists', () => {
    const state = signedInState();
    state.accounts = [];

    expect(renewMockSession(state)).toBeUndefined();
  });
});

describe('closeMockSession', () => {
  it('closes the token of the cookie and drops the cookie', () => {
    const state = signedInState();

    closeMockSession(state);

    expect(state.refreshTokens.get('mock-refresh-1')?.status).toBe('closed');
    expect(state.cookie).toBeUndefined();
  });

  it('does nothing without a cookie', () => {
    const state = createMockAuthState();

    expect(() => {
      closeMockSession(state);
    }).not.toThrow();
  });
});
