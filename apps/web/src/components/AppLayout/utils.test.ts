import { describe, expect, it } from 'vitest';

import { buildSessionResponse } from '../../test/session';
import type { SessionSummary } from './types';
import {
  formatConnectedAccounts,
  getProfileCardLabel,
  getProfileLabel,
  isCount,
  isName,
  keepAllowedItems,
  toSessionSummary,
} from './utils';

describe('isName', () => {
  it('accepts a text', () => {
    expect(isName('Maison Lumen')).toBe(true);
  });

  it.each([undefined, null, '', '   ', 42, {}])('rejects %j', (name) => {
    expect(isName(name)).toBe(false);
  });
});

describe('isCount', () => {
  it.each([0, 1, 5, 120])('accepts %j', (count) => {
    expect(isCount(count)).toBe(true);
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '5', null, undefined])(
    'rejects %j',
    (count) => {
      expect(isCount(count)).toBe(false);
    },
  );
});

describe('formatConnectedAccounts', () => {
  it('writes the plural from two accounts', () => {
    expect(formatConnectedAccounts(5)).toBe('5 comptes connectés');
    expect(formatConnectedAccounts(2)).toBe('2 comptes connectés');
  });

  it.each([
    [1, '1 compte connecté'],
    [0, '0 compte connecté'],
  ])('writes the singular for %j', (count, expected) => {
    expect(formatConnectedAccounts(count)).toBe(expected);
  });

  it.each([-1, 2.5, Number.NaN, '5', undefined])('writes nothing for %j', (count) => {
    expect(formatConnectedAccounts(count)).toBeUndefined();
  });
});

describe('getProfileLabel', () => {
  it('names the user', () => {
    expect(getProfileLabel(' Camille Roux ')).toBe('Mon profil, Camille Roux');
  });

  it.each([undefined, null, '', '   ', 42])('falls back to "Mon profil" for %j', (userName) => {
    expect(getProfileLabel(userName)).toBe('Mon profil');
  });
});

describe('getProfileCardLabel', () => {
  it('names the user first, as the card shows it', () => {
    expect(getProfileCardLabel(' Camille Roux ')).toBe('Camille Roux, Mon profil');
  });

  it.each([undefined, null, '', '   ', 42, ['Camille Roux']])(
    'falls back to "Mon profil" for %j',
    (userName) => {
      expect(getProfileCardLabel(userName)).toBe('Mon profil');
    },
  );
});

describe('toSessionSummary', () => {
  it('takes the names of the user and of the workspace, the role, and no count', () => {
    const { user, workspace } = buildSessionResponse();

    expect(toSessionSummary({ user, workspace })).toEqual({
      userName: 'Camille Roux',
      workspaceName: 'Maison Lumen',
      role: 'admin',
    });
  });

  it.each([undefined, null])('gives nothing for %j', (session) => {
    expect(toSessionSummary(session)).toBeUndefined();
  });

  it('passes blank names on, which the navigation leaves out', () => {
    const { user, workspace } = buildSessionResponse();

    expect(
      toSessionSummary({ user: { ...user, name: '' }, workspace: { ...workspace, name: ' ' } }),
    ).toEqual({ userName: '', workspaceName: ' ', role: 'admin' });
  });
});

describe('keepAllowedItems', () => {
  const items = [
    { label: 'Brouillons', to: '/brouillons' },
    { label: 'À valider', to: '/validation', isForReviewers: true },
    { label: 'Comptes', to: '/comptes', isForReviewers: false },
  ] as const;

  it('keeps every entry for a user who approves posts', () => {
    expect(keepAllowedItems({ items, session: { canReviewPosts: true } })).toEqual(items);
  });

  it.each([
    [undefined],
    [{}],
    [{ canReviewPosts: false }],
    [{ canReviewPosts: 'oui' } as unknown as SessionSummary],
  ])('leaves the entries of the admins out for %j', (session) => {
    expect(keepAllowedItems({ items, session }).map(({ label }) => label)).toEqual([
      'Brouillons',
      'Comptes',
    ]);
  });

  it('gives nothing without entries', () => {
    expect(keepAllowedItems({ items: [], session: { canReviewPosts: true } })).toEqual([]);
  });
});
