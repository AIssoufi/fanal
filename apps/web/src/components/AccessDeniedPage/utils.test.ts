import { describe, expect, it } from 'vitest';

import { ApiError } from '../../api/ApiError';
import {
  formatAccessDeniedDescription,
  formatSentMessage,
  getAccessRequestError,
  isAccessNotNeededError,
} from './utils';

/** Base of the types of the problems of the API. */
const PROBLEM_TYPE_BASE = 'https://fanal.issoufi.fr/problems/';

/** Message of a server that does not answer. */
const FAILED = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

/**
 * Builds a refusal of the API.
 *
 * @param params The status and the code of the problem.
 * @returns The error that the client throws.
 */
function refusal({ status, code }: { status: number; code?: string }): ApiError {
  return new ApiError({
    status,
    problem: code === undefined ? undefined : { type: `${PROBLEM_TYPE_BASE}${code}` },
  });
}

describe('formatAccessDeniedDescription', () => {
  it('names the workspace of the viewer, without its blanks', () => {
    expect(formatAccessDeniedDescription(' Maison Lumen ')).toBe(
      'Votre rôle de lecteur dans l’espace Maison Lumen permet de consulter le calendrier et les statistiques, mais pas de créer de publication.',
    );
  });

  it.each(['', '   ', undefined, null, 42])('leaves the workspace out for %j', (name) => {
    expect(formatAccessDeniedDescription(name)).toBe(
      'Votre rôle de lecteur permet de consulter le calendrier et les statistiques, mais pas de créer de publication.',
    );
  });
});

describe('formatSentMessage', () => {
  it('names the admin who receives the request', () => {
    expect(formatSentMessage('Camille Roux ')).toBe(
      'Demande envoyée à Camille Roux. Vous recevrez un e-mail dès sa réponse.',
    );
  });

  it.each(['', ' ', undefined, null, {}])(
    'tells the request sent without a name for %j',
    (name) => {
      expect(formatSentMessage(name)).toBe(
        'Demande envoyée. Vous recevrez un e-mail dès sa réponse.',
      );
    },
  );
});

describe('getAccessRequestError', () => {
  it.each([
    [
      'a role that needs no access',
      refusal({ status: 409, code: 'access-not-needed' }),
      'Votre rôle vous permet déjà de créer des publications\u00a0: rechargez la page.',
    ],
    [
      'a workspace without an admin',
      refusal({ status: 409, code: 'no-admin' }),
      'Votre espace de travail n’a plus d’administrateur pour recevoir la demande. Écrivez à fanal@issoufi.fr.',
    ],
    [
      'too many requests',
      refusal({ status: 429, code: 'too-many-attempts' }),
      'Vous avez déjà envoyé 3 demandes aujourd’hui. Réessayez demain.',
    ],
    [
      'a 429 without a problem',
      refusal({ status: 429 }),
      'Vous avez déjà envoyé 3 demandes aujourd’hui. Réessayez demain.',
    ],
    ['a server error', refusal({ status: 503 }), FAILED],
    ['another conflict', refusal({ status: 409, code: 'last-admin' }), FAILED],
    ['a lost network', new TypeError('Failed to fetch'), FAILED],
    ['nothing', undefined, FAILED],
  ])('tells %s', (_case, error, message) => {
    expect(getAccessRequestError(error)).toBe(message);
  });
});

describe('isAccessNotNeededError', () => {
  it('sees the 409 of a role that already creates posts', () => {
    expect(isAccessNotNeededError(refusal({ status: 409, code: 'access-not-needed' }))).toBe(true);
  });

  it.each([
    ['a workspace without an admin', refusal({ status: 409, code: 'no-admin' })],
    ['a 409 without a problem', refusal({ status: 409 })],
    ['too many requests', refusal({ status: 429, code: 'too-many-attempts' })],
    ['a lost network', new TypeError('Failed to fetch')],
    ['a plain object with the code', { status: 409, code: 'access-not-needed' }],
    ['nothing', undefined],
  ])('says nothing of the role for %s', (_case, error) => {
    expect(isAccessNotNeededError(error)).toBe(false);
  });
});
