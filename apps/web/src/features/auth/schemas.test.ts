import { describe, expect, it } from 'vitest';

import { loginSchema, signupSchema } from './schemas';

/** Valid sign-up, as typed. */
const VALID_SIGNUP = {
  name: ' Camille Roux ',
  email: ' camille@maisonlumen.fr ',
  password: 'Lanterne2026',
  workspaceName: 'Maison Lumen ',
  terms: true,
};

/**
 * Lists the error of each field that a schema refused.
 *
 * @param issues Issues of a failed parse.
 * @returns The field and the message of each issue.
 */
function describeIssues(issues: readonly { path: PropertyKey[]; message: string }[]) {
  return issues.map((issue) => ({ field: issue.path[0], message: issue.message }));
}

describe('loginSchema', () => {
  it('gives the body of the sign-in, the address without its blanks', () => {
    const result = loginSchema.parse({
      email: '  camille@maisonlumen.fr ',
      password: ' secret ',
      remember: false,
    });

    expect(result).toEqual({
      email: 'camille@maisonlumen.fr',
      password: ' secret ',
      remember: false,
    });
  });

  it('asks for the address and the password', () => {
    const result = loginSchema.safeParse({ email: ' ', password: '', remember: true });

    expect(describeIssues(result.error?.issues ?? [])).toEqual([
      { field: 'email', message: 'Saisissez votre adresse e-mail.' },
      { field: 'password', message: 'Saisissez votre mot de passe.' },
    ]);
  });

  it('tells the end of the domain is missing, as the SystemFeedback mockup', () => {
    const result = loginSchema.safeParse({
      email: 'camille@maisonlumen',
      password: 'x',
      remember: true,
    });

    expect(result.error?.issues[0]?.message).toBe(
      'Il manque la fin de l’adresse, par exemple .fr ou .com.',
    );
  });

  it('refuses a value that is not text', () => {
    expect(loginSchema.safeParse({ email: 7, password: null, remember: 'yes' }).success).toBe(
      false,
    );
  });
});

describe('signupSchema', () => {
  it('gives the values without their surrounding blanks', () => {
    expect(signupSchema.parse(VALID_SIGNUP)).toEqual({
      name: 'Camille Roux',
      email: 'camille@maisonlumen.fr',
      password: 'Lanterne2026',
      workspaceName: 'Maison Lumen',
      terms: true,
    });
  });

  it('gives each field the message of the mockup', () => {
    const result = signupSchema.safeParse({
      name: '  ',
      email: 'camille@',
      password: 'lanterne',
      workspaceName: '',
      terms: false,
    });

    expect(describeIssues(result.error?.issues ?? [])).toEqual([
      { field: 'name', message: 'Renseignez votre nom et celui de votre marque.' },
      { field: 'email', message: 'Saisissez une adresse e-mail complète.' },
      { field: 'password', message: 'Le mot de passe doit respecter les trois règles.' },
      { field: 'workspaceName', message: 'Renseignez votre nom et celui de votre marque.' },
      { field: 'terms', message: 'Acceptez les conditions pour continuer.' },
    ]);
  });

  it('tells the limits of the API past them', () => {
    const result = signupSchema.safeParse({
      ...VALID_SIGNUP,
      name: 'a'.repeat(121),
      email: `${'a'.repeat(316)}@x.fr`,
      password: `A1${'a'.repeat(255)}`,
    });

    expect(describeIssues(result.error?.issues ?? [])).toEqual([
      {
        field: 'name',
        message: 'Raccourcissez votre nom ou celui de votre marque : 120 caractères au plus.',
      },
      { field: 'email', message: 'Saisissez une adresse e-mail de 320 caractères au plus.' },
      { field: 'password', message: 'Raccourcissez le mot de passe : 256 caractères au plus.' },
    ]);
  });
});
