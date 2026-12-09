import { describe, expect, it } from 'vitest';

import { findGoogleSignUpIssues, toGoogleMockAccount } from './googleSignUp';

/** Google account with a name. */
const NAMED = { email: 'jade.morel@gmail.com', name: 'Jade Morel' };

/** Google account without a name. */
const NAMELESS = { email: 'sans.nom@gmail.com', name: null };

describe('findGoogleSignUpIssues', () => {
  it('lets a complete body go', () => {
    const body = { workspace_name: 'Atelier Morel', accept_terms: true };

    expect(findGoogleSignUpIssues({ body, signUp: NAMED })).toEqual([]);
  });

  it('reads a null name as no name', () => {
    const body = { name: null, workspace_name: 'Atelier Morel', accept_terms: true };

    expect(findGoogleSignUpIssues({ body, signUp: NAMED })).toEqual([]);
    expect(findGoogleSignUpIssues({ body, signUp: NAMELESS })).toEqual([
      { field: 'name', code: 'blank_name' },
    ]);
  });

  it('checks a name sent even when Google gave one', () => {
    const body = { name: 7, workspace_name: 'Atelier Morel', accept_terms: true };

    expect(findGoogleSignUpIssues({ body, signUp: NAMED })).toEqual([
      { field: 'name', code: 'string_type' },
    ]);
  });

  it.each([
    ['120 characters', 'M'.repeat(120), []],
    ['121 characters', 'M'.repeat(121), [{ field: 'workspace_name', code: 'string_too_long' }]],
    ['blanks', '  ', [{ field: 'workspace_name', code: 'blank_name' }]],
  ])('checks a brand of %s', (_case, workspaceName, issues) => {
    const body = { workspace_name: workspaceName, accept_terms: true };

    expect(findGoogleSignUpIssues({ body, signUp: NAMED })).toEqual(issues);
  });

  it('asks the name only once the other fields are valid, as Pydantic then the use case', () => {
    const body = { workspace_name: '', accept_terms: true };

    expect(findGoogleSignUpIssues({ body, signUp: NAMELESS })).toEqual([
      { field: 'workspace_name', code: 'string_too_short' },
    ]);
  });
});

describe('toGoogleMockAccount', () => {
  it('keeps the name of Google over the one of the body, without a password', () => {
    const body = { name: 'Autre Nom', workspace_name: ' Atelier Morel ', accept_terms: true };

    expect(toGoogleMockAccount({ body, signUp: NAMED })).toMatchObject({
      email: 'jade.morel@gmail.com',
      name: 'Jade Morel',
      password: '',
      timeZone: 'Europe/Paris',
      workspace: { name: 'Atelier Morel', role: 'admin', requires_review: false },
    });
  });

  it('takes the name of the body, without its blanks, when Google gave none', () => {
    const body = { name: ' Inès Morel ', workspace_name: 'Atelier Morel', accept_terms: true };

    expect(toGoogleMockAccount({ body, signUp: NAMELESS }).name).toBe('Inès Morel');
  });

  it.each([undefined, null, [], 'text'])('builds empty names from the body %j', (body) => {
    const account = toGoogleMockAccount({ body, signUp: NAMELESS });

    expect(account.name).toBe('');
    expect(account.workspace.name).toBe('');
  });

  it('gives each account its own ids', () => {
    const body = { workspace_name: 'Atelier Morel', accept_terms: true };
    const first = toGoogleMockAccount({ body, signUp: NAMED });
    const second = toGoogleMockAccount({ body, signUp: NAMED });

    expect(first.id).not.toBe(second.id);
    expect(first.workspace.id).not.toBe(second.workspace.id);
  });
});
