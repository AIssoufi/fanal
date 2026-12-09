import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { GOOGLE_SIGN_UP_QUERY_KEY } from '../../../../../../api/constants';
import { sessionStore } from '../../../../../../api/session/store';
import { MOCK_GOOGLE_SIGN_UP } from '../../../../../../mocks/auth/constants';
import { mockAuthState } from '../../../../../../mocks/auth/state';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../test/query';
import type { GoogleSignupFormValues } from '../../../../types';
import { type UseGoogleSignupFormParams, useGoogleSignupForm } from './useGoogleSignupForm';

/** Step that can be sent, Google having given the name. */
const READY: GoogleSignupFormValues = { name: '', workspaceName: 'Atelier Morel', terms: true };

/** Route of the step of the sign-up with Google. */
const ROUTE = apiUrl('/auth/google/signup');

/**
 * Renders the hook with its own data layer, which holds the address of Google.
 *
 * @param params Parameters of the hook.
 * @returns The result of the hook and the client of the data layer.
 */
function renderForm(params: UseGoogleSignupFormParams = {}) {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(GOOGLE_SIGN_UP_QUERY_KEY, { ...MOCK_GOOGLE_SIGN_UP });
  const view = renderHook(() => useGoogleSignupForm(params), {
    wrapper: createQueryWrapper(queryClient),
  });
  return { ...view, queryClient };
}

/** Parameters of {@link typeValues}. */
interface TypeValuesParams {
  /** Result of the hook. */
  result: { current: ReturnType<typeof useGoogleSignupForm> };
  /** Values to type. */
  values: Partial<GoogleSignupFormValues>;
}

/**
 * Types values in the form of the hook, as a user would.
 *
 * @param params The hook result and the values to type.
 */
function typeValues({ result, values }: TypeValuesParams) {
  act(() => {
    Object.entries(values).forEach(([field, value]) => {
      result.current.form.setValue(field as keyof GoogleSignupFormValues, value);
    });
  });
}

/** Parameters of {@link answerProblem}. */
interface AnswerProblemParams {
  /** HTTP status. */
  status: number;
  /** Code of the problem of Fanal. */
  code: string;
  /** Refused values of a 422. */
  errors?: { field: string; code: string }[];
  /** Headers of the answer, such as `Retry-After`. */
  headers?: Record<string, string>;
}

/**
 * Answers the step with a problem of Fanal.
 *
 * @param params The status and the code of the problem, with its refused values.
 */
function answerProblem({ status, code, errors, headers }: AnswerProblemParams) {
  server.use(
    http.post(ROUTE, () =>
      HttpResponse.json(
        { type: `https://fanal.issoufi.fr/problems/${code}`, status, errors },
        { status, headers },
      ),
    ),
  );
}

describe('useGoogleSignupForm', () => {
  it('starts empty, waiting for the brand alone when Google gave the name', () => {
    const { result } = renderForm();

    expect(result.current.blocker).toBe('Renseignez le nom de votre marque.');
    expect(result.current.formError).toBeUndefined();
    expect(result.current.endError).toBeUndefined();
  });

  it('waits for both names when Google gave none', () => {
    const { result } = renderForm({ asksName: true });

    typeValues({ result, values: READY });

    expect(result.current.blocker).toBe('Renseignez votre nom et celui de votre marque.');
  });

  it('waits for the terms once the brand is there', () => {
    const { result } = renderForm();

    typeValues({ result, values: { ...READY, terms: false } });

    expect(result.current.blocker).toBe('Acceptez les conditions pour continuer.');
  });

  it('creates the account, opens its session, forgets the address, then calls onSignedUp', async () => {
    const onSignedUp = vi.fn(() => {
      expect(sessionStore.getState().session?.user.email).toBe(MOCK_GOOGLE_SIGN_UP.email);
    });
    const { result, queryClient } = renderForm({ onSignedUp });
    typeValues({ result, values: READY });

    expect(result.current.blocker).toBeUndefined();
    await act(() => result.current.submit());

    expect(onSignedUp).toHaveBeenCalledOnce();
    expect(queryClient.getQueryData(GOOGLE_SIGN_UP_QUERY_KEY)).toBeUndefined();
    const account = mockAuthState.accounts.find(
      (candidate) => candidate.email === MOCK_GOOGLE_SIGN_UP.email,
    );
    expect(account).toMatchObject({ name: 'Jade Morel', workspace: { name: 'Atelier Morel' } });
  });

  it('sends the name typed when Google gave none', async () => {
    mockAuthState.googleSignUp = { email: 'sans.nom@gmail.com', name: null };
    const { result } = renderForm({ asksName: true });
    typeValues({ result, values: { ...READY, name: '  Inès Morel ' } });

    await act(() => result.current.submit());

    expect(sessionStore.getState().session?.user.name).toBe('Inès Morel');
  });

  it('works without any parameter', async () => {
    const { result } = renderHook(() => useGoogleSignupForm(), {
      wrapper: createQueryWrapper(),
    });
    typeValues({ result, values: READY });

    await act(() => result.current.submit());

    expect(sessionStore.getState().session?.user.email).toBe(MOCK_GOOGLE_SIGN_UP.email);
  });

  it('ends the step when the sign-up expired, without a session', async () => {
    answerProblem({ status: 401, code: 'google-sign-up-expired' });
    const onSignedUp = vi.fn();
    const { result } = renderForm({ onSignedUp });
    typeValues({ result, values: READY });

    await act(() => result.current.submit());

    expect(result.current.endError).toBe(
      'Votre connexion avec Google a expiré. Recommencez depuis la page de connexion.',
    );
    expect(result.current.formError).toBeUndefined();
    expect(onSignedUp).not.toHaveBeenCalled();
    expect(sessionStore.getState().session).toBeNull();
  });

  it('ends the step when an account took the address meanwhile', async () => {
    answerProblem({ status: 409, code: 'email-taken' });
    const { result } = renderForm();
    typeValues({ result, values: READY });

    await act(() => result.current.submit());

    expect(result.current.endError).toBe(
      'Un compte Fanal utilise déjà cette adresse. Connectez-vous avec Google pour l’ouvrir.',
    );
  });

  it('keeps the form and tells a lost network above it', async () => {
    server.use(http.post(ROUTE, () => HttpResponse.error()));
    const { result } = renderForm();
    typeValues({ result, values: READY });

    await act(() => result.current.submit());

    expect(result.current.formError).toBe(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
    expect(result.current.endError).toBeUndefined();
  });

  it('keeps the form and tells the wait of a 429', async () => {
    answerProblem({ status: 429, code: 'too-many-attempts', headers: { 'Retry-After': '120' } });
    const { result } = renderForm();
    typeValues({ result, values: READY });

    await act(() => result.current.submit());

    expect(result.current.formError).toBe('Trop de tentatives. Réessayez dans 2 minutes.');
  });

  it('marks the fields that the API refused as errors of the server', async () => {
    answerProblem({
      status: 422,
      code: 'invalid-request',
      errors: [
        { field: 'workspace_name', code: 'blank_name' },
        { field: 'accept_terms', code: 'terms_not_accepted' },
      ],
    });
    const { result } = renderForm();
    typeValues({ result, values: READY });

    await act(() => result.current.submit());

    expect(result.current.form.getFieldState('workspaceName').error).toMatchObject({
      type: 'server',
      message: 'Renseignez le nom de votre marque.',
    });
    expect(result.current.form.getFieldState('terms').error).toMatchObject({
      type: 'server',
      message: 'Acceptez les conditions pour continuer.',
    });
  });

  it('forgets the error of the form at the next sending', async () => {
    server.use(http.post(ROUTE, () => HttpResponse.error(), { once: true }));
    const { result } = renderForm();
    typeValues({ result, values: READY });
    await act(() => result.current.submit());
    expect(result.current.formError).toBeDefined();

    await act(() => result.current.submit());

    expect(result.current.formError).toBeUndefined();
  });
});
