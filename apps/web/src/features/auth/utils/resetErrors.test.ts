import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { PROBLEM_TYPE_BASE } from '../../../api/constants';
import {
  getNewPasswordErrors,
  getResetRequestErrors,
  isInvalidResetLinkError,
} from './resetErrors';

/** Message of a request that the API failed or never received. */
const UNREACHABLE = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

/** Message of a password reset link that no longer works. */
const INVALID_LINK =
  'Ce lien n’est plus valable\u00a0: il a expiré ou a déjà servi. Demandez-en un nouveau.';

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

describe('isInvalidResetLinkError', () => {
  it('is true for the 400 of a link that no longer works', () => {
    expect(isInvalidResetLinkError(problemError({ status: 400, code: 'invalid-reset-link' }))).toBe(
      true,
    );
  });

  it('is true for a 422 that refuses the token', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'token', code: 'string_too_long' }],
    });

    expect(isInvalidResetLinkError(error)).toBe(true);
  });

  it('is false for a 422 that refuses the password alone', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'password', code: 'password_rules' }],
    });

    expect(isInvalidResetLinkError(error)).toBe(false);
  });

  it('is false for a 422 without the list of refused values', () => {
    expect(isInvalidResetLinkError(problemError({ status: 422, code: 'invalid-request' }))).toBe(
      false,
    );
  });

  it('is false for a 400 of another kind', () => {
    expect(isInvalidResetLinkError(new ApiError({ status: 400 }))).toBe(false);
  });

  it.each([undefined, null, 'invalid-reset-link', new TypeError('Failed to fetch')])(
    'is false for %j',
    (error) => {
      expect(isInvalidResetLinkError(error)).toBe(false);
    },
  );
});

describe('getResetRequestErrors', () => {
  it('puts an incomplete address on its field', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'email', code: 'incomplete_email' }],
    });

    expect(getResetRequestErrors(error)).toEqual([
      { field: 'email', message: 'Saisissez une adresse e-mail complète.' },
    ]);
  });

  it('puts an address too long on its field', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'email', code: 'string_too_long' }],
    });

    expect(getResetRequestErrors(error)).toEqual([
      { field: 'email', message: 'Saisissez une adresse e-mail de 320 caractères au plus.' },
    ]);
  });

  it('gives an unknown rule of the address the message of an incomplete one', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'email', code: 'missing' }],
    });

    expect(getResetRequestErrors(error)).toEqual([
      { field: 'email', message: 'Saisissez une adresse e-mail complète.' },
    ]);
  });

  it('tells the wait of a 429', () => {
    const error = problemError({ status: 429, code: 'too-many-attempts', retryAfterSeconds: 3000 });

    expect(getResetRequestErrors(error)).toEqual([
      { message: 'Trop de tentatives. Réessayez dans 50 minutes.' },
    ]);
  });

  it.each([
    ['a lost network', new TypeError('Failed to fetch')],
    ['a server error', new ApiError({ status: 503 })],
    ['an unknown problem', problemError({ status: 400, code: 'invalid-reset-link' })],
    ['a value that is not an error', undefined],
  ])('tells the server does not answer after %s', (_case, error) => {
    expect(getResetRequestErrors(error)).toEqual([{ message: UNREACHABLE }]);
  });
});

describe('getNewPasswordErrors', () => {
  it('puts a refused password on its field', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'password', code: 'password_rules' }],
    });

    expect(getNewPasswordErrors(error)).toEqual([
      { field: 'password', message: 'Le mot de passe doit respecter les trois règles.' },
    ]);
  });

  it('tells a password too long', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'password', code: 'string_too_long' }],
    });

    expect(getNewPasswordErrors(error)).toEqual([
      {
        field: 'password',
        message: 'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.',
      },
    ]);
  });

  it('tells a link that no longer works', () => {
    expect(getNewPasswordErrors(problemError({ status: 400, code: 'invalid-reset-link' }))).toEqual(
      [{ message: INVALID_LINK }],
    );
  });

  it('tells a link whose token the API refused', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [
        { field: 'password', code: 'password_rules' },
        { field: 'token', code: 'string_too_short' },
      ],
    });

    expect(getNewPasswordErrors(error)).toEqual([{ message: INVALID_LINK }]);
  });

  it('tells the server does not answer after a lost network', () => {
    expect(getNewPasswordErrors(new TypeError('Failed to fetch'))).toEqual([
      { message: UNREACHABLE },
    ]);
  });

  it('tells the server does not answer after a 422 on no known field', () => {
    const error = problemError({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'confirmation', code: 'missing' }],
    });

    expect(getNewPasswordErrors(error)).toEqual([{ message: UNREACHABLE }]);
  });
});
