import { describe, expect, it } from 'vitest';

import { buildSessionResponse } from '../../test/session';
import { sessionStore } from './store';

describe('sessionStore', () => {
  it('starts without a session', () => {
    expect(sessionStore.getState().session).toBeNull();
  });

  it('keeps the session that the API answered', () => {
    const response = buildSessionResponse({ access_token: 'first', expires_in: 900 });

    sessionStore.getState().openSession({ response, now: 1000 });

    expect(sessionStore.getState().session).toEqual({
      accessToken: 'first',
      expiresAt: 901_000,
      user: response.user,
      workspace: response.workspace,
    });
  });

  it('dates the expiry from the current time by default', () => {
    const before = Date.now();

    sessionStore.getState().openSession({ response: buildSessionResponse({ expires_in: 60 }) });

    expect(sessionStore.getState().session?.expiresAt).toBeGreaterThanOrEqual(before + 60_000);
  });

  it('replaces the session before', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse({ access_token: 'a' }) });
    sessionStore.getState().openSession({ response: buildSessionResponse({ access_token: 'b' }) });

    expect(sessionStore.getState().session?.accessToken).toBe('b');
  });

  it('forgets the session once closed', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse() });

    sessionStore.getState().closeSession();

    expect(sessionStore.getState().session).toBeNull();
  });
});
