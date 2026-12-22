import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { getAccountSettingsErrors } from './errors';

/** Start of the `type` of the problems of Fanal. */
const PROBLEMS = 'https://fanal.issoufi.fr/problems/';

/** Message of a request that the API failed or never received. */
const UNREACHABLE = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

describe('getAccountSettingsErrors', () => {
  it('puts each refused value on its field', () => {
    const error = new ApiError({
      status: 422,
      problem: {
        type: `${PROBLEMS}invalid-request`,
        errors: [
          { field: 'display_name', code: 'blank_name' },
          { field: 'signature', code: 'string_too_long' },
        ],
      },
    });

    expect(getAccountSettingsErrors(error)).toEqual([
      { field: 'name', message: 'Renseignez le nom affiché du compte.' },
      { field: 'signature', message: 'Raccourcissez la signature\u00a0: 200 caractères au plus.' },
    ]);
  });

  it('tells a name too long, and a rule it does not know', () => {
    const error = new ApiError({
      status: 422,
      problem: {
        type: `${PROBLEMS}invalid-request`,
        errors: [
          { field: 'display_name', code: 'string_too_long' },
          { field: 'signature', code: 'string_type' },
        ],
      },
    });

    expect(getAccountSettingsErrors(error)).toEqual([
      { field: 'name', message: 'Raccourcissez le nom\u00a0: 120 caractères au plus.' },
      { field: 'signature', message: 'Raccourcissez la signature\u00a0: 200 caractères au plus.' },
    ]);
  });

  it('tells the whole form of a refused slot, which the form never sends', () => {
    const error = new ApiError({
      status: 422,
      problem: {
        type: `${PROBLEMS}invalid-request`,
        errors: [{ field: 'slots.0', code: 'string_pattern_mismatch' }],
      },
    });

    expect(getAccountSettingsErrors(error)).toEqual([{ message: UNREACHABLE }]);
  });

  it.each([
    [
      'role-not-allowed',
      403,
      'Seuls les administrateurs peuvent changer les paramètres d’un compte.',
    ],
    ['account-not-found', 404, 'Ce compte n’est plus connecté à l’espace de travail.'],
  ])('tells the problem %s to the whole form', (code, status, message) => {
    const error = new ApiError({ status, problem: { type: `${PROBLEMS}${code}`, status } });

    expect(getAccountSettingsErrors(error)).toEqual([{ message }]);
  });

  it.each([new ApiError({ status: 503 }), new TypeError('Failed to fetch'), undefined, 'erreur'])(
    'tells that the server does not answer for %j',
    (error) => {
      expect(getAccountSettingsErrors(error)).toEqual([{ message: UNREACHABLE }]);
    },
  );
});
