import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from './constants';
import { mockAuthState, resetMockAuth } from './state';
import {
  closeMockSession,
  createMockAuthState,
  findLoginIssues,
  findMockAccount,
  findSignupIssues,
  hasMockPassword,
  isMockDemoVisitor,
  normalizeEmail,
  openMockSession,
  readBodyMembers,
  renewMockSession,
  toGoogleFailurePage,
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
  it('starts with the account of Camille, its password reset link, the demo visitor, and no cookie', () => {
    const state = createMockAuthState();

    expect(state.accounts.map((account) => account.email)).toEqual([
      DEMO_ACCOUNT.email,
      'demo@maisonlumen.fr',
    ]);
    expect(state.refreshTokens.size).toBe(0);
    expect(state.sessions.size).toBe(0);
    expect(state.accessTokens.size).toBe(0);
    expect(state.accounts[0]).toMatchObject({
      timeZone: 'Europe/Paris',
      passwordChangedAt: '2026-09-03T07:30:00Z',
    });
    expect([...state.resetLinks]).toEqual([
      ['mock-reset-demo', { accountId: DEMO_ACCOUNT.id, status: 'active' }],
    ]);
    expect(state.cookie).toBeUndefined();
  });

  it('gives the demo visitor the editor role in Maison Lumen, without review nor password', () => {
    const visitor = createMockAuthState().accounts[1];

    expect(visitor).toMatchObject({
      name: 'Visiteur Démo',
      password: '',
      workspace: { id: DEMO_ACCOUNT.workspace.id, role: 'editor', requires_review: false },
    });
  });

  it('gives a new copy each time', () => {
    const state = createMockAuthState();
    state.accounts.forEach((account) => {
      account.workspace.name = 'Changed';
    });

    expect(createMockAuthState().accounts.map(({ workspace }) => workspace.name)).toEqual([
      'Maison Lumen',
      'Maison Lumen',
    ]);
  });
});

describe('resetMockAuth', () => {
  it('forgets the accounts, the links and the cookie of the tests', () => {
    mockAuthState.accounts.push({ ...toMockAccount(VALID_SIGNUP) });
    mockAuthState.resetLinks.set('mock-reset-9', { accountId: DEMO_ACCOUNT.id, status: 'active' });
    mockAuthState.cookie = 'mock-refresh-9';

    resetMockAuth();

    expect(mockAuthState.accounts).toHaveLength(2);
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

describe('isMockDemoVisitor', () => {
  it.each(['demo@maisonlumen.fr', ' Demo@MaisonLumen.FR\n'])(
    'tells the demo account, %j',
    (email) => {
      expect(isMockDemoVisitor(email)).toBe(true);
    },
  );

  it.each(['', 'camille@maisonlumen.fr', 'demo@maisonlumen.com', 'demo'])(
    'tells that %j is not the demo account',
    (email) => {
      expect(isMockDemoVisitor(email)).toBe(false);
    },
  );
});

describe('toGoogleFailurePage', () => {
  it.each([
    ['/publier', '/connexion?echec=erreur&retour=%2Fpublier'],
    ['/calendrier?vue=semaine', '/connexion?echec=erreur&retour=%2Fcalendrier%3Fvue%3Dsemaine'],
  ])('keeps the page %j to come back to', (returnPath, page) => {
    expect(toGoogleFailurePage(returnPath)).toBe(page);
  });

  it.each(['/', '//evil.example', 'https://evil.example/', '', 12, null, undefined])(
    'leaves out the dashboard or a value that is not a page of the app, %j',
    (returnPath) => {
      expect(toGoogleFailurePage(returnPath)).toBe('/connexion?echec=erreur');
    },
  );
});

describe('hasMockPassword', () => {
  it.each(['Lanterne2026', ' ', 'a'])('tells that the password %j is one', (password) => {
    expect(hasMockPassword({ password })).toBe(true);
  });

  it('tells that an account created with Google, or the demo account, has none', () => {
    expect(hasMockPassword({ password: '' })).toBe(false);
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
      timeZone: 'Europe/Paris',
      workspace: { name: 'Atelier Morel', role: 'admin' },
    });
    expect(account.id).not.toBe(account.workspace.id);
  });

  it('dates the password of the new account from now', () => {
    const before = Date.now();

    const account = toMockAccount(VALID_SIGNUP);

    expect(Date.parse(account.passwordChangedAt)).toBeGreaterThanOrEqual(before);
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
      user: {
        id: account.id,
        email: account.email,
        name: account.name,
        is_demo: false,
        has_password: true,
      },
      workspace: account.workspace,
    });
    expect(state.cookie).toBe('mock-refresh-1');
    expect(state.refreshTokens.get('mock-refresh-1')).toEqual({
      accountId: account.id,
      sessionId: 'mock-session-1',
      persistent: true,
      status: 'active',
    });
  });

  it('opens a session started now, which its access token names', () => {
    const state = createMockAuthState();
    const [account] = state.accounts;
    if (!account) {
      throw new Error('The demo account is missing');
    }
    const before = Date.now();

    openMockSession({ state, account, persistent: false });

    const session = state.sessions.get('mock-session-1');
    expect(session?.accountId).toBe(account.id);
    expect(Date.parse(session?.startedAt ?? '')).toBeGreaterThanOrEqual(before);
    expect(state.accessTokens.get('mock-access-1')).toEqual({
      accountId: account.id,
      sessionId: 'mock-session-1',
    });
  });

  it('keeps the session it is given, and when it started', () => {
    const state = createMockAuthState();
    const [account] = state.accounts;
    if (!account) {
      throw new Error('The demo account is missing');
    }
    state.sessions.set('mock-session-7', { accountId: account.id, startedAt: '2026-12-01T08:15Z' });

    openMockSession({ state, account, persistent: false, sessionId: 'mock-session-7' });

    expect(state.sessions.get('mock-session-7')?.startedAt).toBe('2026-12-01T08:15Z');
    expect(state.sessions.has('mock-session-1')).toBe(false);
    expect(state.refreshTokens.get('mock-refresh-1')?.sessionId).toBe('mock-session-7');
    expect(state.accessTokens.get('mock-access-1')?.sessionId).toBe('mock-session-7');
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

  it('keeps the session of the token, and when it started', () => {
    const state = signedInState();
    const startedAt = state.sessions.get('mock-session-1')?.startedAt;

    renewMockSession(state);

    expect(state.refreshTokens.get('mock-refresh-2')?.sessionId).toBe('mock-session-1');
    expect(state.accessTokens.get('mock-access-2')?.sessionId).toBe('mock-session-1');
    expect([...state.sessions.keys()]).toEqual(['mock-session-1']);
    expect(state.sessions.get('mock-session-1')?.startedAt).toBe(startedAt);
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
