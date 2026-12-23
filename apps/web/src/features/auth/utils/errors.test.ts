import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { PROBLEM_TYPE_BASE } from '../../../api/constants';
import {
  formatRetryWait,
  formatTooManyAttempts,
  getGoogleSignupEnd,
  getGoogleSignupErrors,
  getLoginErrors,
  getSignupErrors,
  isGoogleSignUpExpired,
} from './errors';

/** Message of a request that the API failed or never received. */
const UNREACHABLE = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

/** Parameters of {@link problemError}. */
interface ProblemErrorParams {
  /** HTTP status. */
  status: number;
  /** Code of the problem of Fanal. */
  code?: string;
  /** Refused values of a 422. */
  errors?: { field: string; code: string }[];
  /** Seconds of `Retry-After`. */
  retryAfterSeconds?: number;
}

/**
 * Builds the error that the API client throws for a problem of Fanal.
 *
 * @param params The status, the code and the details of the problem.
 * @returns The error.
 */
function problemError({ status, code, errors, retryAfterSeconds }: ProblemErrorParams): ApiError {
  const type = code === undefined ? undefined : `${PROBLEM_TYPE_BASE}${code}`;
  return new ApiError({ status, problem: { type, status, errors }, retryAfterSeconds });
}

describe('formatRetryWait', () => {
  it.each([
    { seconds: 700, sentence: 'Réessayez dans 12 minutes.' },
    { seconds: 60, sentence: 'Réessayez dans 1 minute.' },
    { seconds: 0, sentence: 'Réessayez dans 1 minute.' },
    { seconds: undefined, sentence: 'Réessayez dans quelques minutes.' },
    { seconds: -5, sentence: 'Réessayez dans quelques minutes.' },
    { seconds: Number.NaN, sentence: 'Réessayez dans quelques minutes.' },
  ])('says "$sentence" for $seconds seconds', ({ seconds, sentence }) => {
    expect(formatRetryWait(seconds)).toBe(sentence);
  });
});

describe('formatTooManyAttempts', () => {
  it.each([
    [720, 'Trop de tentatives. Réessayez dans 12 minutes.'],
    [721, 'Trop de tentatives. Réessayez dans 13 minutes.'],
    [61, 'Trop de tentatives. Réessayez dans 2 minutes.'],
    [60, 'Trop de tentatives. Réessayez dans 1 minute.'],
    [1, 'Trop de tentatives. Réessayez dans 1 minute.'],
    [0, 'Trop de tentatives. Réessayez dans 1 minute.'],
  ])('tells a wait of %i seconds', (seconds, message) => {
    expect(formatTooManyAttempts(seconds)).toBe(message);
  });

  it.each([undefined, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'tells a few minutes for a wait of %s',
    (seconds) => {
      expect(formatTooManyAttempts(seconds)).toBe(
        'Trop de tentatives. Réessayez dans quelques minutes.',
      );
    },
  );
});

describe('getLoginErrors', () => {
  it('tells a wrong address or password', () => {
    expect(getLoginErrors(problemError({ status: 401, code: 'invalid-credentials' }))).toEqual([
      { message: 'Adresse e-mail ou mot de passe incorrect.' },
    ]);
  });

  it('tells an account without workspace', () => {
    expect(getLoginErrors(problemError({ status: 403, code: 'no-workspace' }))).toEqual([
      {
        message:
          'Ce compte n’appartient à aucun espace de travail. Demandez une invitation à un administrateur de votre équipe.',
      },
    ]);
  });

  it('tells the wait of too many attempts', () => {
    const error = problemError({ status: 429, code: 'too-many-attempts', retryAfterSeconds: 300 });

    expect(getLoginErrors(error)).toEqual([
      { message: 'Trop de tentatives. Réessayez dans 5 minutes.' },
    ]);
  });

  it('tells too many attempts for a 429 without problem, such as one of a proxy', () => {
    expect(getLoginErrors(new ApiError({ status: 429 }))).toEqual([
      { message: 'Trop de tentatives. Réessayez dans quelques minutes.' },
    ]);
  });

  it('marks the fields that a 422 refused', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [
        { field: 'password', code: 'string_too_long' },
        { field: 'email', code: 'missing' },
      ],
    });

    expect(getLoginErrors(error)).toEqual([
      {
        field: 'password',
        message: 'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.',
      },
      { field: 'email', message: 'Saisissez votre adresse e-mail.' },
    ]);
  });

  it.each([
    ['a lost network', new TypeError('Failed to fetch')],
    ['a server error', new ApiError({ status: 503 })],
    ['a problem of another form', problemError({ status: 409, code: 'email-taken' })],
    ['an inherited code', problemError({ status: 400, code: 'constructor' })],
    ['nothing', undefined],
  ])('tells the server does not answer after %s', (_case, error) => {
    expect(getLoginErrors(error)).toEqual([{ message: UNREACHABLE }]);
  });
});

describe('getSignupErrors', () => {
  it('marks the address that another account uses', () => {
    expect(getSignupErrors(problemError({ status: 409, code: 'email-taken' }))).toEqual([
      {
        field: 'email',
        message: 'Un compte utilise déjà cette adresse. Connectez-vous ou choisissez-en une autre.',
      },
    ]);
  });

  it('marks one error per field, the first the API gave', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [
        { field: 'workspace_name', code: 'blank_name' },
        { field: 'email', code: 'incomplete_email' },
        { field: 'email', code: 'string_too_long' },
        { field: 'password', code: 'password_rules' },
      ],
    });

    expect(getSignupErrors(error)).toEqual([
      { field: 'workspaceName', message: 'Renseignez votre nom et celui de votre marque.' },
      { field: 'email', message: 'Saisissez une adresse e-mail complète.' },
      { field: 'password', message: 'Le mot de passe doit respecter les trois règles.' },
    ]);
  });

  it('gives an unknown rule the message of its field', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'name', code: 'string_type' }],
    });

    expect(getSignupErrors(error)).toEqual([
      { field: 'name', message: 'Renseignez votre nom et celui de votre marque.' },
    ]);
  });

  it.each([
    ['unknown fields', [{ field: 'terms', code: 'missing' }]],
    ['an inherited field', [{ field: 'toString', code: 'missing' }]],
    ['no list', undefined],
  ])('tells the server does not answer for a 422 on %s', (_case, errors) => {
    const error = problemError({ status: 422, code: 'invalid-request', errors });

    expect(getSignupErrors(error)).toEqual([{ message: UNREACHABLE }]);
  });

  it('does not take a wrong password for a sign-up error', () => {
    expect(getSignupErrors(problemError({ status: 401, code: 'invalid-credentials' }))).toEqual([
      { message: UNREACHABLE },
    ]);
  });
});

describe('isGoogleSignUpExpired', () => {
  it('knows the 401 of an expired sign-up with Google', () => {
    expect(
      isGoogleSignUpExpired(problemError({ status: 401, code: 'google-sign-up-expired' })),
    ).toBe(true);
  });

  it.each([
    ['another 401', problemError({ status: 401, code: 'invalid-session' })],
    ['a 401 without a code', problemError({ status: 401 })],
    ['a lost network', new TypeError('Failed to fetch')],
    ['nothing', undefined],
    ['null', null],
  ])('refuses %s', (_case, error) => {
    expect(isGoogleSignUpExpired(error)).toBe(false);
  });
});

describe('getGoogleSignupEnd', () => {
  it('ends the step on an expired sign-up', () => {
    expect(getGoogleSignupEnd(problemError({ status: 401, code: 'google-sign-up-expired' }))).toBe(
      'Votre connexion avec Google a expiré. Recommencez depuis la page de connexion.',
    );
  });

  it('ends the step on an address that an account took meanwhile', () => {
    expect(getGoogleSignupEnd(problemError({ status: 409, code: 'email-taken' }))).toBe(
      'Un compte Fanal utilise déjà cette adresse. Connectez-vous avec Google pour l’ouvrir.',
    );
  });

  it.each([
    ['a 422', problemError({ status: 422, code: 'invalid-request' })],
    ['a 429', problemError({ status: 429, code: 'too-many-attempts' })],
    ['a 500', problemError({ status: 500 })],
    ['a lost network', new TypeError('Failed to fetch')],
    ['nothing', undefined],
  ])('keeps the form on %s', (_case, error) => {
    expect(getGoogleSignupEnd(error)).toBeUndefined();
  });
});

describe('getGoogleSignupErrors', () => {
  it('marks the fields that the API refused', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [
        { field: 'name', code: 'blank_name' },
        { field: 'workspace_name', code: 'string_too_long' },
        { field: 'accept_terms', code: 'terms_not_accepted' },
      ],
    });

    expect(getGoogleSignupErrors(error)).toEqual([
      { field: 'name', message: 'Renseignez votre nom et celui de votre marque.' },
      {
        field: 'workspaceName',
        message: 'Raccourcissez le nom de votre marque\u00a0: 120 caractères au plus.',
      },
      { field: 'terms', message: 'Acceptez les conditions pour continuer.' },
    ]);
  });

  it('tells the wait of a 429', () => {
    const error = problemError({ status: 429, code: 'too-many-attempts', retryAfterSeconds: 600 });

    expect(getGoogleSignupErrors(error)).toEqual([
      { message: 'Trop de tentatives. Réessayez dans 10 minutes.' },
    ]);
  });

  it.each([
    ['a lost network', new TypeError('Failed to fetch')],
    ['a 500', problemError({ status: 500 })],
    ['a 422 on no field of the form', problemError({ status: 422, code: 'invalid-request' })],
  ])('tells that the server does not answer on %s', (_case, error) => {
    expect(getGoogleSignupErrors(error)).toEqual([{ message: UNREACHABLE }]);
  });
});
