import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import type { ProblemIssue } from '../../../api/types';
import {
  formatPasswordlessProof,
  getDeletionRefusal,
  getDeletionSummary,
  getOnlyAdminLines,
  getProofOutcomeRefusal,
  getProofStartRefusal,
  isLastAdminRefusal,
  toOnlyAdminPreview,
} from './deletion';

/** Start of the `type` of the problems of Fanal. */
const PROBLEMS = 'https://fanal.issoufi.fr/problems/';

/** Address of an account that signs in with Google. */
const EMAIL = 'jade.morel@example.com';

/** Parameters of {@link createProblem}. */
interface CreateProblemParams {
  /** Status of the answer. */
  status: number;
  /** Code of the problem, the end of its `type`. */
  code: string;
  /** Refused values of a 422. */
  errors?: ProblemIssue[];
}

/**
 * Builds the error of a refusal of the API.
 *
 * @param params The status, the code and the refused values.
 * @returns The error.
 */
function createProblem({ status, code, errors }: CreateProblemParams): ApiError {
  return new ApiError({ status, problem: { type: `${PROBLEMS}${code}`, status, errors } });
}

describe('getDeletionSummary', () => {
  it('leaves the posts to a workspace that has other members', () => {
    expect(
      getDeletionSummary({ workspaceName: 'Maison Lumen', otherMembers: 2, hasPassword: true }),
    ).toEqual({
      deleted: [
        'Votre nom, votre adresse e-mail et votre mot de passe',
        'Vos sessions ouvertes, sur tous vos appareils',
        'Votre place dans l’équipe de Maison Lumen',
      ],
      kept: [
        'Vos publications, vos brouillons et vos commentaires, dans l’espace Maison Lumen, sous le nom «\u00a0Un ancien membre\u00a0»',
        'Vos publications programmées, qui partent à la date prévue',
      ],
    });
  });

  it('deletes the workspace of a user alone in it, and leaves nothing', () => {
    expect(
      getDeletionSummary({ workspaceName: 'Atelier Morel', otherMembers: 0, hasPassword: true }),
    ).toEqual({
      deleted: [
        'Votre nom, votre adresse e-mail et votre mot de passe',
        'Vos sessions ouvertes, sur tous vos appareils',
        'L’espace Atelier Morel, dont personne d’autre ne fait partie\u00a0: ses publications, ses médias et ses comptes connectés',
        'Ses publications programmées, qui ne partiront pas',
      ],
      kept: [],
    });
  });

  it.each([{ otherMembers: 0 }, { otherMembers: 3 }])(
    'ends with the Google account of a user without a password, with $otherMembers other members',
    ({ otherMembers }) => {
      const { deleted, kept } = getDeletionSummary({
        workspaceName: 'Atelier Morel',
        otherMembers,
        hasPassword: false,
      });

      expect(deleted[0]).toBe('Votre nom et votre adresse e-mail');
      expect(kept.at(-1)).toBe('Votre compte Google, que Fanal ne modifie pas');
    },
  );
});

describe('getOnlyAdminLines', () => {
  it('counts the other members', () => {
    expect(getOnlyAdminLines({ workspaceName: 'Maison Lumen', otherMembers: 2 })).toEqual([
      'Vous êtes la seule personne à administrer l’espace Maison Lumen, et 2 autres personnes en font partie.',
      'Dans Comptes et équipe, donnez le rôle «\u00a0Administrateur\u00a0» à l’une d’elles, puis revenez supprimer votre compte. Rien n’est supprimé.',
    ]);
  });

  it.each([{ otherMembers: 1 }, { otherMembers: 0 }])(
    'speaks of one person for $otherMembers other members',
    ({ otherMembers }) => {
      expect(getOnlyAdminLines({ workspaceName: 'Maison Lumen', otherMembers })).toEqual([
        'Vous êtes la seule personne à administrer l’espace Maison Lumen, et une autre personne en fait partie.',
        'Dans Comptes et équipe, donnez le rôle «\u00a0Administrateur\u00a0» à cette personne, puis revenez supprimer votre compte. Rien n’est supprimé.',
      ]);
    },
  );
});

describe('formatPasswordlessProof', () => {
  it('names the address of the account', () => {
    expect(formatPasswordlessProof(EMAIL)).toBe(
      'Votre compte n’a pas de mot de passe. Confirmez avec votre compte Google jade.morel@example.com\u00a0: vous reviendrez ici pour la dernière étape.',
    );
  });
});

describe('getProofOutcomeRefusal', () => {
  it.each([
    {
      outcome: 'refus',
      message: 'Connexion avec Google annulée. Rien n’est supprimé.',
      tone: 'neutral',
    },
    {
      outcome: 'expire',
      message: 'La connexion avec Google a pris trop de temps. Rien n’est supprimé. Réessayez.',
      tone: 'danger',
    },
    {
      outcome: 'autre-compte',
      message:
        'Ce n’est pas le compte Google de votre compte Fanal. Rien n’est supprimé. Choisissez jade.morel@example.com.',
      tone: 'danger',
    },
    {
      outcome: 'indisponible',
      message: 'La connexion avec Google n’est pas disponible pour le moment. Rien n’est supprimé.',
      tone: 'danger',
    },
    {
      outcome: 'erreur',
      message: 'La connexion avec Google a échoué. Rien n’est supprimé. Réessayez.',
      tone: 'danger',
    },
  ] as const)('tells why for "$outcome"', ({ outcome, message, tone }) => {
    expect(getProofOutcomeRefusal({ outcome, email: EMAIL })).toEqual({
      message,
      tone,
      place: 'google',
    });
  });

  it.each([{ outcome: 'confirme' }, { outcome: undefined }] as const)(
    'has nothing to tell for $outcome',
    ({ outcome }) => {
      expect(getProofOutcomeRefusal({ outcome, email: EMAIL })).toBeUndefined();
    },
  );
});

describe('getProofStartRefusal', () => {
  it('tells that Google is not available when the API refuses', () => {
    const error = createProblem({ status: 503, code: 'google-sign-in-unavailable' });

    expect(getProofStartRefusal(error)).toEqual({
      message: 'La connexion avec Google n’est pas disponible pour le moment. Rien n’est supprimé.',
      tone: 'danger',
      place: 'google',
    });
  });

  it.each([
    { name: 'a lost network', error: new TypeError('Failed to fetch') },
    { name: 'the lowest failure of the API, a 500', error: new ApiError({ status: 500 }) },
    {
      name: 'an API without its database',
      error: createProblem({ status: 503, code: 'database-unavailable' }),
    },
  ])('tells that nothing answered for $name', ({ error }) => {
    expect(getProofStartRefusal(error)).toEqual({
      message: 'Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez.',
      tone: 'danger',
      place: 'google',
    });
  });

  it.each([
    { name: 'too many requests', error: new ApiError({ status: 429, retryAfterSeconds: 60 }) },
    { name: 'the highest refusal, a 499', error: new ApiError({ status: 499 }) },
    {
      name: 'the shared demo account',
      error: createProblem({ status: 403, code: 'demo-account-locked' }),
    },
  ])('proposes another try for $name', ({ error }) => {
    expect(getProofStartRefusal(error)).toEqual({
      message: 'La connexion avec Google a échoué. Rien n’est supprimé. Réessayez.',
      tone: 'danger',
      place: 'google',
    });
  });
});

describe('getDeletionRefusal', () => {
  it.each([
    { code: 'wrong_password', message: 'Mot de passe incorrect. Rien n’est supprimé.' },
    { code: 'string_too_short', message: 'Saisissez votre mot de passe.' },
    { code: 'new_rule', message: 'Mot de passe incorrect. Rien n’est supprimé.' },
  ])('puts "$code" under the field', ({ code, message }) => {
    const error = createProblem({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'password', code }],
    });

    expect(getDeletionRefusal({ error, wasConfirmed: false })).toEqual({
      message,
      tone: 'danger',
      place: 'password',
    });
  });

  it.each([
    { seconds: 700, wait: 'Réessayez dans 12 minutes.' },
    { seconds: 30, wait: 'Réessayez dans 1 minute.' },
    { seconds: undefined, wait: 'Réessayez dans quelques minutes.' },
  ])('tells the wait after too many attempts: $wait', ({ seconds, wait }) => {
    const error = new ApiError({ status: 429, retryAfterSeconds: seconds });

    expect(getDeletionRefusal({ error, wasConfirmed: false })).toEqual({
      message: `Trop de tentatives. Rien n’est supprimé. ${wait}`,
      tone: 'danger',
      place: 'form',
    });
  });

  it.each([
    {
      code: 'google-proof-missing',
      wasConfirmed: false,
      message: 'Confirmez d’abord avec Google. Rien n’est supprimé.',
      isInline: true,
    },
    {
      code: 'google-proof-missing',
      wasConfirmed: true,
      message: 'La confirmation avec Google a expiré. Rien n’est supprimé. Confirmez à nouveau.',
    },
    {
      code: 'google-proof-expired',
      wasConfirmed: true,
      message: 'La confirmation avec Google a expiré. Rien n’est supprimé. Confirmez à nouveau.',
    },
  ])(
    'sends to Google for "$code", confirmed before: $wasConfirmed',
    ({ code, wasConfirmed, message, isInline }) => {
      const error = createProblem({ status: 409, code });

      expect(getDeletionRefusal({ error, wasConfirmed })).toEqual({
        message,
        tone: 'danger',
        place: 'google',
        isInline,
      });
    },
  );

  it.each([
    { name: 'a 500', error: new ApiError({ status: 500 }) },
    { name: 'an unknown problem', error: createProblem({ status: 409, code: 'something-new' }) },
    {
      name: 'a 422 on no known field',
      error: createProblem({ status: 422, code: 'invalid-request', errors: [] }),
    },
  ])('tells that the deletion failed for $name', ({ error }) => {
    expect(getDeletionRefusal({ error, wasConfirmed: false })).toEqual({
      message: 'La suppression a échoué. Rien n’est supprimé. Réessayez dans quelques instants.',
      tone: 'danger',
      place: 'form',
    });
  });

  it('does not say that nothing is deleted when no answer came back', () => {
    const error = new TypeError('Failed to fetch');

    expect(getDeletionRefusal({ error, wasConfirmed: false })).toEqual({
      message: 'Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez.',
      tone: 'danger',
      place: 'form',
    });
  });
});

describe('isLastAdminRefusal', () => {
  it('knows the refusal of the last admin alone', () => {
    expect(isLastAdminRefusal(createProblem({ status: 409, code: 'last-admin' }))).toBe(true);
    expect(isLastAdminRefusal(createProblem({ status: 409, code: 'google-proof-expired' }))).toBe(
      false,
    );
    expect(isLastAdminRefusal(new TypeError('Failed to fetch'))).toBe(false);
  });
});

describe('toOnlyAdminPreview', () => {
  const preview = { workspace_name: 'Maison Lumen', other_members: 2, is_only_admin: false };

  it('takes the numbers read again', () => {
    const latest = { ...preview, other_members: 4 };

    expect(toOnlyAdminPreview({ preview, latest })).toEqual({
      workspace_name: 'Maison Lumen',
      other_members: 4,
      is_only_admin: true,
    });
  });

  it('keeps the numbers of the dialog when the new read failed', () => {
    expect(toOnlyAdminPreview({ preview })).toEqual({ ...preview, is_only_admin: true });
  });

  it('counts one other member at least, as the refusal tells', () => {
    const latest = { ...preview, other_members: 0 };

    expect(toOnlyAdminPreview({ preview, latest }).other_members).toBe(1);
  });
});
