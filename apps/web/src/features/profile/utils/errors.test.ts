import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { getPasswordChangeErrors, getProfileErrors } from './errors';

/** Start of the `type` of the problems of Fanal. */
const PROBLEMS = 'https://fanal.issoufi.fr/problems/';

/** Message of a request that the API failed or never received. */
const UNREACHABLE = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

describe('getProfileErrors', () => {
  it('puts a taken address on its field', () => {
    const error = new ApiError({
      status: 409,
      problem: { type: `${PROBLEMS}email-taken`, status: 409 },
    });

    expect(getProfileErrors(error)).toEqual([
      {
        field: 'email',
        message: 'Un autre compte utilise déjà cette adresse. Choisissez-en une autre.',
      },
    ]);
  });

  it('puts each refused value on its field', () => {
    const error = new ApiError({
      status: 422,
      problem: {
        type: `${PROBLEMS}invalid-request`,
        errors: [
          { field: 'name', code: 'string_too_long' },
          { field: 'email', code: 'incomplete_email' },
        ],
      },
    });

    expect(getProfileErrors(error)).toEqual([
      { field: 'name', message: 'Raccourcissez votre nom\u00a0: 120 caractères au plus.' },
      { field: 'email', message: 'Saisissez une adresse e-mail complète.' },
    ]);
  });

  it('gives an unknown rule of a field the message of the field', () => {
    const error = new ApiError({
      status: 422,
      problem: { type: `${PROBLEMS}invalid-request`, errors: [{ field: 'name', code: 'new' }] },
    });

    expect(getProfileErrors(error)).toEqual([
      { field: 'name', message: 'Renseignez votre prénom et votre nom.' },
    ]);
  });

  it('tells the whole card a refused time zone, which no field shows', () => {
    const error = new ApiError({
      status: 422,
      problem: {
        type: `${PROBLEMS}invalid-request`,
        errors: [{ field: 'time_zone', code: 'unknown_time_zone' }],
      },
    });

    expect(getProfileErrors(error)).toEqual([{ message: UNREACHABLE }]);
  });

  it('tells a lost network or a server error to the whole card', () => {
    expect(getProfileErrors(new TypeError('Failed to fetch'))).toEqual([{ message: UNREACHABLE }]);
    expect(getProfileErrors(new ApiError({ status: 503 }))).toEqual([{ message: UNREACHABLE }]);
    expect(getProfileErrors(undefined)).toEqual([{ message: UNREACHABLE }]);
  });
});

describe('getPasswordChangeErrors', () => {
  it('puts a wrong current password on its field', () => {
    const error = new ApiError({
      status: 422,
      problem: {
        type: `${PROBLEMS}invalid-request`,
        errors: [{ field: 'current_password', code: 'wrong_password' }],
      },
    });

    expect(getPasswordChangeErrors(error)).toEqual([
      { field: 'currentPassword', message: 'Mot de passe actuel incorrect.' },
    ]);
  });

  it('puts a new password that breaks a rule on its field', () => {
    const error = new ApiError({
      status: 422,
      problem: {
        type: `${PROBLEMS}invalid-request`,
        errors: [{ field: 'new_password', code: 'password_rules' }],
      },
    });

    expect(getPasswordChangeErrors(error)).toEqual([
      {
        field: 'newPassword',
        message:
          'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.',
      },
    ]);
  });

  it('tells the wait of a 429 to the whole form', () => {
    const error = new ApiError({
      status: 429,
      problem: { type: `${PROBLEMS}too-many-attempts` },
      retryAfterSeconds: 600,
    });

    expect(getPasswordChangeErrors(error)).toEqual([
      { message: 'Trop de tentatives. Réessayez dans 10 minutes.' },
    ]);
  });

  it('tells a lost network to the whole form', () => {
    expect(getPasswordChangeErrors(new TypeError('Failed to fetch'))).toEqual([
      { message: UNREACHABLE },
    ]);
  });
});
