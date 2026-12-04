import { describe, expect, it } from 'vitest';

import { getRoleLabel, getRoleName, isRole } from './roles';

describe('isRole', () => {
  it.each(['admin', 'editor', 'viewer'])('takes %s', (value) => {
    expect(isRole(value)).toBe(true);
  });

  it.each(['owner', 'Admin', '', null, undefined, 0, {}])('refuses %j', (value) => {
    expect(isRole(value)).toBe(false);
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

describe('getRoleName', () => {
  it.each([
    ['admin', 'administrateur'],
    ['editor', 'rédacteur'],
    ['viewer', 'lecteur'],
  ])('names %s %s inside a sentence', (role, name) => {
    expect(getRoleName(role)).toBe(name);
  });

  it.each(['owner', 'EDITOR', undefined, null, 3])('writes nothing for %j', (role) => {
    expect(getRoleName(role)).toBe('');
  });
});
