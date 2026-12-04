import { describe, expect, it } from 'vitest';

import { formatInvitationSubtitle, formatInvitationTitle } from './utils';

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
      'Votre rôle dans l’équipe : rédacteur.',
    );
    expect(formatInvitationSubtitle({ invitedBy: '  ', role: 'viewer' })).toBe(
      'Votre rôle dans l’équipe : lecteur.',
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
