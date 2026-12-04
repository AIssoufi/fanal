import { describe, expect, it } from 'vitest';

import {
  formatSentDetails,
  formatSentTitle,
  formatWorkspaceLabel,
  getReviewCell,
  getRoleLabel,
  isReviewedRole,
  isRole,
} from './labels';

/** End of the text of the sent step, after the role. */
const SENT_DETAILS_END =
  'Le lien d’invitation reste valable 7 jours. Le nouveau membre apparaîtra dans l’équipe dès qu’il l’aura accepté.';

describe('isRole', () => {
  it.each(['admin', 'editor', 'viewer'])('takes %s', (value) => {
    expect(isRole(value)).toBe(true);
  });

  it.each(['owner', 'Admin', '', null, undefined, 0, {}])('refuses %j', (value) => {
    expect(isRole(value)).toBe(false);
  });
});

describe('formatWorkspaceLabel', () => {
  it('names the workspace as the Accounts mockup does', () => {
    expect(formatWorkspaceLabel('Maison Lumen')).toBe('Espace de travail Maison Lumen');
  });

  it('drops the blanks around the name', () => {
    expect(formatWorkspaceLabel('  Atelier Nord ')).toBe('Espace de travail Atelier Nord');
  });

  it.each(['', '   ', undefined, null, 42])('writes nothing for %j', (name) => {
    expect(formatWorkspaceLabel(name)).toBeUndefined();
  });
});

describe('getRoleLabel', () => {
  it.each([
    ['admin', 'Administrateur'],
    ['editor', 'Rédacteur'],
    ['viewer', 'Lecteur'],
  ])('names %s %s', (role, label) => {
    expect(getRoleLabel(role)).toBe(label);
  });

  it.each(['owner', undefined, null])('writes nothing for %j', (role) => {
    expect(getRoleLabel(role)).toBe('');
  });
});

describe('formatSentTitle', () => {
  it('tells the address invited', () => {
    expect(formatSentTitle('lea@maisonlumen.fr')).toBe('Invitation envoyée à lea@maisonlumen.fr');
  });
});

describe('formatSentDetails', () => {
  it.each([
    ['editor', 'rédacteur'],
    ['admin', 'administrateur'],
    ['viewer', 'lecteur'],
  ])('tells the role %s in lowercase, then the validity of the link', (role, label) => {
    expect(formatSentDetails(role)).toBe(`Rôle ${label}. ${SENT_DETAILS_END}`);
  });

  it('tells only the validity of the link for an unknown role', () => {
    expect(formatSentDetails('owner')).toBe(SENT_DETAILS_END);
  });
});

describe('isReviewedRole', () => {
  it.each([
    ['editor', true],
    ['admin', false],
    ['viewer', false],
    ['owner', false],
    [undefined, false],
  ])('answers for %j: %s', (role, expected) => {
    expect(isReviewedRole(role)).toBe(expected);
  });
});

describe('getReviewCell', () => {
  it.each([
    ['admin', false, true, 'free'],
    ['admin', true, false, 'free'],
    ['editor', true, true, 'toggle'],
    ['editor', false, true, 'toggle'],
    ['editor', true, false, 'required'],
    ['editor', false, false, 'free'],
    ['editor', 'oui', false, 'free'],
    ['viewer', false, true, 'none'],
    ['owner', true, true, 'none'],
    [undefined, undefined, true, 'none'],
  ])('shows a %s reviewed %j to a manager %s: %s', (role, requiresReview, canManage, expected) => {
    expect(getReviewCell({ role, requiresReview, canManage })).toBe(expected);
  });
});
