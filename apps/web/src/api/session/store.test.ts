import { describe, expect, it } from 'vitest';

import { buildSessionResponse } from '../../test/session';
import { sessionStore } from './store';

describe('sessionStore', () => {
  it('starts without a session nor an expired one', () => {
    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession).toBeNull();
  });

  it('keeps the session that the API answered', () => {
    const response = buildSessionResponse({ access_token: 'first', expires_in: 900 });

    sessionStore.getState().openSession({ response, now: 1000 });

    expect(sessionStore.getState().session).toEqual({
      accessToken: 'first',
      expiresAt: 901_000,
      user: response.user,
      workspace: response.workspace,
      remember: false,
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

  it('keeps the choice to stay signed in through a renewal', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse(), remember: true });

    sessionStore.getState().openSession({ response: buildSessionResponse({ access_token: 'b' }) });

    expect(sessionStore.getState().session?.remember).toBe(true);
  });

  it('takes a new choice to stay signed in over the one before', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse(), remember: true });

    sessionStore.getState().openSession({ response: buildSessionResponse(), remember: false });

    expect(sessionStore.getState().session?.remember).toBe(false);
  });

  it('turns the open session into the expired one', () => {
    const response = buildSessionResponse();
    sessionStore.getState().openSession({ response, remember: true });

    sessionStore.getState().expireSession();

    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession).toEqual({
      user: response.user,
      workspace: response.workspace,
      remember: true,
    });
  });

  it('expires nothing without an open session', () => {
    sessionStore.getState().expireSession();

    expect(sessionStore.getState().expiredSession).toBeNull();
  });

  it('keeps the expired session when nothing is open to expire', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse() });
    sessionStore.getState().expireSession();
    const { expiredSession } = sessionStore.getState();

    sessionStore.getState().expireSession();

    expect(sessionStore.getState().expiredSession).toBe(expiredSession);
  });

  it('forgets the expired session once a session opens', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse(), remember: true });
    sessionStore.getState().expireSession();

    sessionStore.getState().openSession({ response: buildSessionResponse({ access_token: 'b' }) });

    expect(sessionStore.getState().expiredSession).toBeNull();
    expect(sessionStore.getState().session?.accessToken).toBe('b');
  });

  it('gives the user of the session a new name and a new address', () => {
    const response = buildSessionResponse({ access_token: 'kept' });
    sessionStore.getState().openSession({ response, remember: true });

    sessionStore.getState().updateUser({ name: 'Camille Roux-Lemaire', email: 'c@lumen.fr' });

    expect(sessionStore.getState().session).toMatchObject({
      accessToken: 'kept',
      remember: true,
      user: { id: response.user.id, name: 'Camille Roux-Lemaire', email: 'c@lumen.fr' },
      workspace: response.workspace,
    });
  });

  it('keeps the values that it is not given', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse() });

    sessionStore.getState().updateUser({ name: 'Camille Roux-Lemaire' });
    sessionStore
      .getState()
      .updateUser({ name: undefined, email: undefined, hasPassword: undefined });

    expect(sessionStore.getState().session?.user).toMatchObject({
      name: 'Camille Roux-Lemaire',
      email: 'camille@maisonlumen.fr',
      has_password: true,
    });
  });

  it('tells that the user has a password once they chose their first one', () => {
    const response = buildSessionResponse();
    sessionStore.getState().openSession({
      response: { ...response, user: { ...response.user, has_password: false } },
    });

    sessionStore.getState().updateUser({ hasPassword: true });

    expect(sessionStore.getState().session?.user).toMatchObject({
      name: response.user.name,
      has_password: true,
    });
  });

  it('changes nothing without an open session, even an expired one', () => {
    sessionStore.getState().updateUser({ name: 'Camille Roux-Lemaire' });

    expect(sessionStore.getState().session).toBeNull();

    sessionStore.getState().openSession({ response: buildSessionResponse() });
    sessionStore.getState().expireSession();
    const { expiredSession } = sessionStore.getState();

    sessionStore.getState().updateUser({ name: 'Camille Roux-Lemaire' });

    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession).toBe(expiredSession);
  });

  it('forgets the session and the expired one once closed', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse() });
    sessionStore.getState().expireSession();
    sessionStore.getState().openSession({ response: buildSessionResponse() });

    sessionStore.getState().closeSession();

    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession).toBeNull();
  });
});
