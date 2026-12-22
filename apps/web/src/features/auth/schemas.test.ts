import { describe, expect, it } from 'vitest';

import { loginSchema, resetPasswordSchema, resetRequestSchema, signupSchema } from './schemas';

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
        message: 'Raccourcissez votre nom ou celui de votre marque\u00a0: 120 caractères au plus.',
      },
      { field: 'email', message: 'Saisissez une adresse e-mail de 320 caractères au plus.' },
      {
        field: 'password',
        message: 'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.',
      },
    ]);
  });
});

describe('resetRequestSchema', () => {
  it('gives the body of the request, the address without its blanks', () => {
    expect(resetRequestSchema.parse({ email: ' camille@maisonlumen.fr ' })).toEqual({
      email: 'camille@maisonlumen.fr',
    });
  });

  it.each([
    ['', 'Saisissez votre adresse e-mail.'],
    ['   ', 'Saisissez votre adresse e-mail.'],
    ['camille@maisonlumen', 'Il manque la fin de l’adresse, par exemple .fr ou .com.'],
    ['camille', 'Saisissez une adresse e-mail complète.'],
    [
      `${'a'.repeat(310)}@maisonlumen.fr`,
      'Saisissez une adresse e-mail de 320 caractères au plus.',
    ],
  ])('refuses "%s" with the message of the sign-in', (email, message) => {
    const result = resetRequestSchema.safeParse({ email });

    expect(result.success).toBe(false);
    expect(describeIssues(result.error?.issues ?? [])).toEqual([{ field: 'email', message }]);
  });

  it('refuses a value that is not text', () => {
    expect(resetRequestSchema.safeParse({ email: 42 }).success).toBe(false);
    expect(resetRequestSchema.safeParse(null).success).toBe(false);
  });
});

describe('resetPasswordSchema', () => {
  it('gives the new password and its confirmation as typed', () => {
    expect(
      resetPasswordSchema.parse({ password: 'Lanterne2026', confirmation: 'Lanterne2026' }),
    ).toEqual({ password: 'Lanterne2026', confirmation: 'Lanterne2026' });
  });

  it('refuses a password that breaks a rule, with the message of the Signup mockup', () => {
    const result = resetPasswordSchema.safeParse({
      password: 'lanterne',
      confirmation: 'lanterne',
    });

    expect(describeIssues(result.error?.issues ?? [])).toEqual([
      { field: 'password', message: 'Le mot de passe doit respecter les trois règles.' },
    ]);
  });

  it('refuses a confirmation that differs, with the message of the ForgotPassword mockup', () => {
    const result = resetPasswordSchema.safeParse({
      password: 'Lanterne2026',
      confirmation: 'Lanterne2027',
    });

    expect(describeIssues(result.error?.issues ?? [])).toEqual([
      { field: 'confirmation', message: 'Les deux mots de passe ne sont pas identiques.' },
    ]);
  });

  it('refuses an empty confirmation', () => {
    const result = resetPasswordSchema.safeParse({ password: 'Lanterne2026', confirmation: '' });

    expect(result.success).toBe(false);
  });

  it('refuses a password over 256 characters', () => {
    const password = `A1${'a'.repeat(255)}`;
    const result = resetPasswordSchema.safeParse({ password, confirmation: password });

    expect(describeIssues(result.error?.issues ?? [])).toEqual([
      {
        field: 'password',
        message: 'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.',
      },
    ]);
  });

  it('refuses values that are not text', () => {
    expect(resetPasswordSchema.safeParse({ password: 1, confirmation: 1 }).success).toBe(false);
    expect(resetPasswordSchema.safeParse(undefined).success).toBe(false);
  });
});
