import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { INVITATION_DEFAULT_VALUES } from '../constants/forms';
import type { InvitationFormValues } from '../types';
import {
  getInvitationBlocker,
  getInvitationErrors,
  isInvalidInvitationError,
  toAcceptInvitationRequest,
} from './invitation';

/** Base of the types of the problems of the API. */
const PROBLEM_TYPE_BASE = 'https://fanal.issoufi.fr/problems/';

/** Values of a new member ready to be sent. */
const READY: InvitationFormValues = { name: 'Léa Moreau', password: 'Verrerie2026', terms: true };

/**
 * Builds a refusal of the API.
 *
 * @param params The status, the code of the problem and the refused fields with their codes.
 * @returns The error that the client throws.
 */
function refusal({
  status,
  code,
  errors = [],
  retryAfterSeconds,
}: {
  status: number;
  code?: string;
  errors?: { field: string; code: string }[];
  retryAfterSeconds?: number;
}): ApiError {
  return new ApiError({
    status,
    problem: { ...(code !== undefined && { type: `${PROBLEM_TYPE_BASE}${code}` }), errors },
    retryAfterSeconds,
  });
}

describe('getInvitationBlocker', () => {
  it.each([
    [INVITATION_DEFAULT_VALUES, 'Renseignez votre nom.'],
    [{ ...READY, name: '   ' }, 'Renseignez votre nom.'],
    [{ ...READY, name: 'a'.repeat(121) }, 'Raccourcissez votre nom\u00a0: 120 caractères au plus.'],
    [{ ...READY, password: 'verrerie' }, 'Le mot de passe doit respecter les trois règles.'],
    [{ ...READY, password: '' }, 'Le mot de passe doit respecter les trois règles.'],
    [{ ...READY, terms: false }, 'Acceptez les conditions pour continuer.'],
    [{ name: '', password: '', terms: false }, 'Renseignez votre nom.'],
    [{ ...READY, name: '', terms: false }, 'Renseignez votre nom.'],
  ])('tells a new member %j: %s', (values, message) => {
    expect(getInvitationBlocker({ values, hasAccount: false })).toBe(message);
  });

  it('lets a new member send once every rule is met, a name of 120 characters included', () => {
    expect(getInvitationBlocker({ values: READY, hasAccount: false })).toBeUndefined();
    expect(
      getInvitationBlocker({ values: { ...READY, name: 'a'.repeat(120) }, hasAccount: false }),
    ).toBeUndefined();
  });

  it('asks the password alone of an account, whatever its rules', () => {
    expect(getInvitationBlocker({ values: INVITATION_DEFAULT_VALUES, hasAccount: true })).toBe(
      'Saisissez votre mot de passe.',
    );
    expect(
      getInvitationBlocker({
        values: { ...INVITATION_DEFAULT_VALUES, password: 'court' },
        hasAccount: true,
      }),
    ).toBeUndefined();
  });
});

describe('toAcceptInvitationRequest', () => {
  it('sends the name without its blanks and the password of a new member', () => {
    expect(
      toAcceptInvitationRequest({
        values: { ...READY, name: '  Léa Moreau ', password: ' Verrerie2026 ' },
        hasAccount: false,
      }),
    ).toEqual({ name: 'Léa Moreau', password: ' Verrerie2026 ' });
  });

  it('sends the password alone of an account, and never the terms', () => {
    expect(toAcceptInvitationRequest({ values: READY, hasAccount: true })).toEqual({
      password: 'Verrerie2026',
    });
  });
});

describe('isInvalidInvitationError', () => {
  it.each([
    ['a link not found', refusal({ status: 404, code: 'invitation-not-found' })],
    [
      'a refused token',
      refusal({
        status: 422,
        code: 'invalid-request',
        errors: [{ field: 'token', code: 'string_too_long' }],
      }),
    ],
  ])('tells %s', (_case, error) => {
    expect(isInvalidInvitationError(error)).toBe(true);
  });

  it.each([
    [
      'a refused password',
      refusal({
        status: 422,
        code: 'invalid-request',
        errors: [{ field: 'password', code: 'password_rules' }],
      }),
    ],
    ['another 404', refusal({ status: 404, code: 'member-not-found' })],
    ['a server error', refusal({ status: 503 })],
    ['a lost network', new TypeError('Failed to fetch')],
    ['nothing', undefined],
  ])('does not take %s for a dead link', (_case, error) => {
    expect(isInvalidInvitationError(error)).toBe(false);
  });
});

describe('getInvitationErrors', () => {
  it.each([
    [
      refusal({ status: 401, code: 'invalid-credentials' }),
      [
        {
          field: 'password',
          message:
            'Mot de passe incorrect. Vérifiez-le ou choisissez «\u00a0Mot de passe oublié\u00a0?\u00a0».',
        },
      ],
    ],
    [
      refusal({ status: 409, code: 'already-member' }),
      [
        {
          message:
            'Vous faites déjà partie de cet espace de travail. Connectez-vous pour y accéder.',
        },
      ],
    ],
    [
      refusal({ status: 409, code: 'member-elsewhere' }),
      [{ message: 'Votre compte travaille déjà dans un autre espace de travail.' }],
    ],
    [
      refusal({ status: 409, code: 'email-taken' }),
      [
        {
          message:
            'Un compte utilise déjà cette adresse. Connectez-vous ou choisissez-en une autre.',
        },
      ],
    ],
    [
      refusal({ status: 404, code: 'invitation-not-found' }),
      [
        {
          message:
            'Ce lien d’invitation n’est plus valable\u00a0: il a expiré, a déjà servi ou a été remplacé.',
        },
      ],
    ],
  ])('tells the problem %#', (error, errors) => {
    expect(getInvitationErrors(error)).toEqual(errors);
  });

  it('puts the refused name and password on their fields', () => {
    expect(
      getInvitationErrors(
        refusal({
          status: 422,
          code: 'invalid-request',
          errors: [
            { field: 'name', code: 'string_too_long' },
            { field: 'password', code: 'password_rules' },
          ],
        }),
      ),
    ).toEqual([
      { field: 'name', message: 'Raccourcissez votre nom\u00a0: 120 caractères au plus.' },
      { field: 'password', message: 'Le mot de passe doit respecter les trois règles.' },
    ]);
  });

  it('tells the wait of too many attempts', () => {
    expect(
      getInvitationErrors(
        refusal({ status: 429, code: 'too-many-attempts', retryAfterSeconds: 120 }),
      ),
    ).toEqual([{ message: 'Trop de tentatives. Réessayez dans 2 minutes.' }]);
  });

  it.each([
    ['a server error', refusal({ status: 503 })],
    ['a lost network', new TypeError('Failed to fetch')],
    ['an unknown problem', refusal({ status: 409, code: 'last-admin' })],
  ])('tells that the server does not answer for %s', (_case, error) => {
    expect(getInvitationErrors(error)).toEqual([
      { message: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.' },
    ]);
  });
});
