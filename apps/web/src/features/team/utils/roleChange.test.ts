import { describe, expect, it } from 'vitest';

import {
  countAdmins,
  formatBecomeRole,
  formatDemotionDescription,
  formatOwnRoleChanged,
  formatRoleChanged,
  formatRoleFailed,
  formatRoleLabel,
  getMemberName,
  getRoleCell,
  isDemotion,
} from './roleChange';

/** End of the text of the confirmation, after the new role. */
const DEMOTION_END =
  'Vous ne pourrez plus inviter de membres, changer les rôles ni valider les publications. Seul un autre administrateur pourra vous rendre ce rôle.';

describe('getMemberName', () => {
  it('gives the name without its blanks', () => {
    expect(getMemberName({ name: ' Paul Garnier ', email: 'paul@maisonlumen.fr' })).toBe(
      'Paul Garnier',
    );
  });

  it.each([{ name: '' }, { name: '   ' }, { name: 42 }, { name: null }, {}])(
    'falls back on the address for the name %j',
    (member) => {
      expect(getMemberName({ ...member, email: 'paul@maisonlumen.fr' })).toBe(
        'paul@maisonlumen.fr',
      );
    },
  );

  it.each([null, undefined, {}, { name: '', email: '' }, { name: 1, email: 2 }])(
    'gives an empty text for %j',
    (member) => {
      expect(getMemberName(member)).toBe('');
    },
  );
});

describe('formatRoleLabel', () => {
  it('names the member, as the hidden label of the mockup', () => {
    expect(formatRoleLabel({ name: 'Hugo Martin' })).toBe('Rôle de Hugo Martin');
  });

  it('adds « (vous) » for the signed-in user', () => {
    expect(formatRoleLabel({ name: 'Camille Roux', isSelf: true })).toBe(
      'Rôle de Camille Roux (vous)',
    );
  });
});

describe('formatRoleChanged', () => {
  it.each([
    ['editor', 'Paul Garnier est maintenant rédacteur. Un e-mail l’en informe.'],
    ['viewer', 'Paul Garnier est maintenant lecteur. Un e-mail l’en informe.'],
    ['admin', 'Paul Garnier est maintenant administrateur. Un e-mail l’en informe.'],
  ])('tells the new role %s in lowercase', (role, expected) => {
    expect(formatRoleChanged({ name: 'Paul Garnier', role })).toBe(expected);
  });
});

describe('formatOwnRoleChanged', () => {
  it.each([
    ['editor', 'Vous êtes maintenant rédacteur.'],
    ['viewer', 'Vous êtes maintenant lecteur.'],
    ['admin', 'Vous êtes maintenant administrateur.'],
  ])('tells the admin their new role %s', (role, expected) => {
    expect(formatOwnRoleChanged(role)).toBe(expected);
  });

  it.each(['owner', '', undefined, null, 3])('writes nothing for the unknown role %j', (role) => {
    expect(formatOwnRoleChanged(role)).toBeUndefined();
  });
});

describe('formatRoleFailed', () => {
  it('names the member whose role stays', () => {
    expect(formatRoleFailed('Paul Garnier')).toBe(
      'Le rôle de Paul Garnier n’a pas pu être changé.',
    );
  });
});

describe('formatDemotionDescription', () => {
  it.each([
    ['editor', `Vous deviendrez rédacteur. ${DEMOTION_END}`],
    ['viewer', `Vous deviendrez lecteur. ${DEMOTION_END}`],
  ])('tells the role %s that the admin takes', (role, expected) => {
    expect(formatDemotionDescription(role)).toBe(expected);
  });

  it.each(['owner', '', undefined, null])('leaves the unknown role %j out', (role) => {
    expect(formatDemotionDescription(role)).toBe(DEMOTION_END);
  });
});

describe('formatBecomeRole', () => {
  it.each([
    ['editor', 'Devenir rédacteur'],
    ['viewer', 'Devenir lecteur'],
  ])('names the role %s', (role, expected) => {
    expect(formatBecomeRole(role)).toBe(expected);
  });

  it.each(['owner', undefined])('keeps « Devenir » alone for %j', (role) => {
    expect(formatBecomeRole(role)).toBe('Devenir');
  });
});

describe('isDemotion', () => {
  it.each([
    [true, 'admin', 'editor', true],
    [true, 'admin', 'viewer', true],
    [true, 'admin', 'admin', false],
    [false, 'admin', 'editor', false],
    [true, 'editor', 'viewer', false],
    [true, 'editor', 'admin', false],
    [true, undefined, 'editor', false],
  ])('for the user %s, from %s to %s: %s', (isSelf, from, to, expected) => {
    expect(isDemotion({ isSelf, from, to })).toBe(expected);
  });
});

describe('countAdmins', () => {
  it('counts the admins only', () => {
    expect(
      countAdmins([{ role: 'admin' }, { role: 'editor' }, { role: 'admin' }, { role: 'viewer' }]),
    ).toBe(2);
  });

  it.each([null, undefined, []])('counts none in %j', (members) => {
    expect(countAdmins(members)).toBe(0);
  });

  it('ignores the unknown roles', () => {
    expect(countAdmins([{ role: 'Admin' }, {}, { role: null }])).toBe(0);
  });
});

describe('getRoleCell', () => {
  it.each([
    ['editor', true, false, false, 'menu'],
    ['viewer', true, false, true, 'menu'],
    ['admin', true, false, true, 'menu'],
    ['admin', true, true, false, 'menu'],
    ['admin', true, true, true, 'soleAdmin'],
    ['editor', false, false, false, 'pill'],
    ['admin', false, true, true, 'pill'],
    ['owner', true, false, false, 'pill'],
    [undefined, true, false, false, 'pill'],
  ])(
    'shows a %s to a manager %s, self %s, sole admin %s: %s',
    (role, canManage, isSelf, isSoleAdmin, expected) => {
      expect(getRoleCell({ role, canManage, isSelf, isSoleAdmin })).toBe(expected);
    },
  );
});
