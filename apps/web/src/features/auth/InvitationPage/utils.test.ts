import { describe, expect, it } from 'vitest';

import { buildSessionResponse } from '../../../test/session';
import {
  formatElsewhereAdvice,
  formatInvitationSubtitle,
  formatInvitationTitle,
  formatValidityLine,
  formatValidUntil,
  formatWelcomeToast,
  getRoleSummary,
} from './utils';

/** Time of the display: Saturday 5 December 2026, 10:00 in Paris. */
const NOW = Date.parse('2026-12-05T09:00:00Z');

/** Time zone of the tests. */
const PARIS = 'Europe/Paris';

describe('formatInvitationTitle', () => {
  it('names the workspace to join, without its blanks', () => {
    expect(formatInvitationTitle('Maison Lumen')).toBe('Rejoindre Maison Lumen');
    expect(formatInvitationTitle('  Atelier Nord ')).toBe('Rejoindre Atelier Nord');
  });

  it.each(['', '   ', undefined, null, 42])('joins the team without a name for %j', (name) => {
    expect(formatInvitationTitle(name)).toBe('Rejoindre l’équipe');
  });
});

describe('formatInvitationSubtitle', () => {
  it.each([
    ['editor', 'Camille Roux vous invite avec le rôle rédacteur.'],
    ['admin', 'Camille Roux vous invite avec le rôle administrateur.'],
    ['viewer', 'Camille Roux vous invite avec le rôle lecteur.'],
  ])('tells who invites as a %s', (role, line) => {
    expect(formatInvitationSubtitle({ invitedBy: 'Camille Roux', role })).toBe(line);
  });

  it('tells the role alone once the account of the admin is gone', () => {
    expect(formatInvitationSubtitle({ invitedBy: null, role: 'editor' })).toBe(
      'Votre rôle dans l’équipe\u00a0: rédacteur.',
    );
    expect(formatInvitationSubtitle({ invitedBy: '  ', role: 'viewer' })).toBe(
      'Votre rôle dans l’équipe\u00a0: lecteur.',
    );
  });

  it('tells who invites alone for an unknown role', () => {
    expect(formatInvitationSubtitle({ invitedBy: ' Camille Roux ', role: 'owner' })).toBe(
      'Camille Roux vous invite.',
    );
  });

  it.each([{}, { invitedBy: null, role: 'owner' }, { invitedBy: 7, role: 3 }])(
    'writes nothing for %j',
    (params) => {
      expect(formatInvitationSubtitle(params)).toBeUndefined();
    },
  );
});

describe('getRoleSummary', () => {
  it('tells an editor whose posts go through a review that an admin reads them, as the mockup', () => {
    expect(getRoleSummary({ role: 'editor', requiresReview: true })).toBe(
      'Vous écrivez et programmez des publications. Un administrateur les relit avant leur envoi.',
    );
  });

  it.each([
    ['editor', false, 'Vous écrivez et programmez des publications.'],
    ['editor', undefined, 'Vous écrivez et programmez des publications.'],
    [
      'admin',
      true,
      'Vous gérez l’équipe et les comptes, et validez les publications avant leur envoi.',
    ],
    ['viewer', false, 'Vous consultez le calendrier et les statistiques, sans rien modifier.'],
  ])('tells what a %s allows, review %j', (role, requiresReview, sentence) => {
    expect(getRoleSummary({ role, requiresReview })).toBe(sentence);
  });

  it.each([undefined, null, 'owner', 42])('tells nothing for the role %j', (role) => {
    expect(getRoleSummary({ role, requiresReview: true })).toBeUndefined();
  });
});

describe('formatValidUntil', () => {
  it('writes the last day of the link, as the mockup', () => {
    const params = { expiresAt: '2026-12-12T08:00:00Z', now: NOW, timeZone: PARIS };

    expect(formatValidUntil(params)).toBe('samedi 12 décembre');
  });

  it('writes the first day of a month as an ordinal', () => {
    const params = { expiresAt: '2026-12-01T08:00:00Z', now: NOW, timeZone: PARIS };

    expect(formatValidUntil(params)).toBe('mardi 1er décembre');
  });

  it('follows the time zone, and writes another year', () => {
    const params = { expiresAt: '2026-12-31T23:30:00Z', now: NOW };

    expect(formatValidUntil({ ...params, timeZone: PARIS })).toBe('vendredi 1er janvier 2027');
    expect(formatValidUntil({ ...params, timeZone: 'UTC' })).toBe('jeudi 31 décembre');
  });

  it.each([undefined, null, '', 'demain', 42])('writes nothing for the date %j', (expiresAt) => {
    expect(formatValidUntil({ expiresAt, now: NOW, timeZone: PARIS })).toBeUndefined();
  });

  it('writes nothing for an unknown time zone or a time that is not one', () => {
    const expiresAt = '2026-12-12T08:00:00Z';

    expect(formatValidUntil({ expiresAt, now: NOW, timeZone: 'Mars/Olympus' })).toBeUndefined();
    expect(formatValidUntil({ expiresAt, now: Number.NaN, timeZone: PARIS })).toBeUndefined();
  });
});

describe('formatValidityLine', () => {
  it('tells until when the link works, then what to do when it is not for the visitor', () => {
    expect(
      formatValidityLine({ expiresAt: '2026-12-12T08:00:00Z', now: NOW, timeZone: PARIS }),
    ).toBe(
      'Ce lien reste valable jusqu’au samedi 12 décembre. Ce n’est pas vous\u00a0? Ignorez simplement cette invitation.',
    );
  });

  it('keeps the second sentence alone without a valid date', () => {
    expect(formatValidityLine({ expiresAt: null, now: NOW, timeZone: PARIS })).toBe(
      'Ce n’est pas vous\u00a0? Ignorez simplement cette invitation.',
    );
  });
});

describe('formatElsewhereAdvice', () => {
  it('names the admin to ask, as the mockup', () => {
    expect(formatElsewhereAdvice(' Camille Roux ')).toBe(
      'Fanal ne permet qu’un espace par compte. Demandez à Camille Roux d’inviter une autre adresse.',
    );
  });

  it.each([null, undefined, '  ', 42])('asks for another address without the name %j', (name) => {
    expect(formatElsewhereAdvice(name)).toBe(
      'Fanal ne permet qu’un espace par compte. Demandez une invitation pour une autre adresse.',
    );
  });
});

describe('formatWelcomeToast', () => {
  it('welcomes the new member to the workspace, with the role, without their name', () => {
    const session = buildSessionResponse({
      user: {
        id: 'lea',
        email: 'lea@maisonlumen.fr',
        name: 'Léa Moreau',
        is_demo: false,
        has_password: true,
      },
      workspace: { id: 'ws', name: 'Maison Lumen', role: 'editor', requires_review: true },
    });

    expect(formatWelcomeToast(session)).toEqual({
      title: 'Bienvenue dans Maison Lumen',
      message: 'Vous avez rejoint l’espace avec le rôle rédacteur.',
    });
  });

  it('leaves out what is missing', () => {
    expect(formatWelcomeToast(undefined)).toEqual({
      title: 'Bienvenue',
      message: 'Vous avez rejoint l’équipe.',
    });
    expect(
      formatWelcomeToast({
        user: { id: 'x', email: 'x@y.fr', name: '  ', is_demo: false, has_password: true },
        workspace: { id: 'ws', name: ' ', role: 'owner' as 'admin', requires_review: false },
      }),
    ).toEqual({ title: 'Bienvenue', message: 'Vous avez rejoint l’équipe.' });
    expect(
      formatWelcomeToast({
        workspace: {
          id: 'ws',
          name: ' Maison Lumen ',
          role: 'owner' as 'admin',
          requires_review: false,
        },
      }),
    ).toEqual({ title: 'Bienvenue dans Maison Lumen', message: 'Vous avez rejoint l’espace.' });
    expect(
      formatWelcomeToast({
        workspace: { id: 'ws', name: '', role: 'viewer', requires_review: false },
      }),
    ).toEqual({ title: 'Bienvenue', message: 'Vous avez rejoint l’équipe avec le rôle lecteur.' });
  });
});
