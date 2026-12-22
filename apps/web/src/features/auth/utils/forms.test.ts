import { describe, expect, it } from 'vitest';

import { GOOGLE_SIGNUP_DEFAULT_VALUES, SIGNUP_DEFAULT_VALUES } from '../constants/forms';
import {
  getGoogleSignupBlocker,
  getSignupBlocker,
  toGoogleSignUpRequest,
  toSignUpRequest,
} from './forms';

/** Sign-up that can be sent. */
const READY = {
  name: 'Camille Roux',
  email: 'camille@maisonlumen.fr',
  password: 'Lanterne2026',
  workspaceName: 'Maison Lumen',
  terms: true,
};

describe('getSignupBlocker', () => {
  it('lets a complete form go', () => {
    expect(getSignupBlocker(READY)).toBeUndefined();
  });

  it('asks for the names first, as the mockup', () => {
    expect(getSignupBlocker(SIGNUP_DEFAULT_VALUES)).toBe(
      'Renseignez votre nom et celui de votre marque.',
    );
  });

  it('asks for the brand before the address, even after the address', () => {
    expect(getSignupBlocker({ ...READY, email: 'camille', workspaceName: ' ' })).toBe(
      'Renseignez votre nom et celui de votre marque.',
    );
  });

  it('then asks for a complete address', () => {
    expect(getSignupBlocker({ ...READY, email: 'camille@maisonlumen', password: '' })).toBe(
      'Saisissez une adresse e-mail complète.',
    );
  });

  it('then asks for the three rules of the password', () => {
    expect(getSignupBlocker({ ...READY, password: 'lanterne', terms: false })).toBe(
      'Le mot de passe doit respecter les trois règles.',
    );
  });

  it('then asks to accept the terms', () => {
    expect(getSignupBlocker({ ...READY, terms: false })).toBe(
      'Acceptez les conditions pour continuer.',
    );
  });
});

describe('toSignUpRequest', () => {
  it('names the workspace as the API does, and leaves out the terms', () => {
    expect(toSignUpRequest(READY)).toEqual({
      name: 'Camille Roux',
      email: 'camille@maisonlumen.fr',
      password: 'Lanterne2026',
      workspace_name: 'Maison Lumen',
    });
  });
});

/** Step of the sign-up with Google that can be sent, Google having given the name. */
const GOOGLE_READY = { name: '', workspaceName: 'Atelier Morel', terms: true };

describe('getGoogleSignupBlocker', () => {
  it('lets a complete form go without a name when Google gave one', () => {
    expect(getGoogleSignupBlocker({ values: GOOGLE_READY, asksName: false })).toBeUndefined();
  });

  it('asks for the brand alone when Google gave the name', () => {
    expect(getGoogleSignupBlocker({ values: GOOGLE_SIGNUP_DEFAULT_VALUES, asksName: false })).toBe(
      'Renseignez le nom de votre marque.',
    );
  });

  it('asks for both names when Google gave none, as Signup', () => {
    expect(getGoogleSignupBlocker({ values: GOOGLE_SIGNUP_DEFAULT_VALUES, asksName: true })).toBe(
      'Renseignez votre nom et celui de votre marque.',
    );
    expect(getGoogleSignupBlocker({ values: GOOGLE_READY, asksName: true })).toBe(
      'Renseignez votre nom et celui de votre marque.',
    );
  });

  it('lets a complete form go with the name typed', () => {
    const values = { ...GOOGLE_READY, name: 'Jade Morel' };

    expect(getGoogleSignupBlocker({ values, asksName: true })).toBeUndefined();
  });

  it.each(['', '   ', '\u00a0\t'])('takes the brand %j as missing', (workspaceName) => {
    const values = { ...GOOGLE_READY, workspaceName };

    expect(getGoogleSignupBlocker({ values, asksName: false })).toBe(
      'Renseignez le nom de votre marque.',
    );
  });

  it('asks for a shorter brand past 120 characters, and lets 120 go', () => {
    const tooLong = { ...GOOGLE_READY, workspaceName: 'M'.repeat(121) };
    const longest = { ...GOOGLE_READY, workspaceName: 'M'.repeat(120) };

    expect(getGoogleSignupBlocker({ values: tooLong, asksName: false })).toBe(
      'Raccourcissez le nom de votre marque\u00a0: 120 caractères au plus.',
    );
    expect(getGoogleSignupBlocker({ values: longest, asksName: false })).toBeUndefined();
  });

  it('asks for a shorter name past 120 characters when it asks the name', () => {
    const values = { ...GOOGLE_READY, name: 'J'.repeat(121) };

    expect(getGoogleSignupBlocker({ values, asksName: true })).toBe(
      'Raccourcissez votre nom ou celui de votre marque\u00a0: 120 caractères au plus.',
    );
  });

  it('asks for the terms last', () => {
    const values = { ...GOOGLE_READY, terms: false };

    expect(getGoogleSignupBlocker({ values, asksName: false })).toBe(
      'Acceptez les conditions pour continuer.',
    );
  });

  it('ignores a name typed while it does not ask for one', () => {
    const values = { ...GOOGLE_READY, name: '   ' };

    expect(getGoogleSignupBlocker({ values, asksName: false })).toBeUndefined();
  });
});

describe('toGoogleSignUpRequest', () => {
  it('sends the brand and the terms, without a name when Google gave one', () => {
    const values = { name: 'Ignored', workspaceName: 'Atelier Morel', terms: true };

    expect(toGoogleSignUpRequest({ values, asksName: false })).toEqual({
      workspace_name: 'Atelier Morel',
      accept_terms: true,
    });
  });

  it('sends the name typed when Google gave none', () => {
    const values = { name: 'Jade Morel', workspaceName: 'Atelier Morel', terms: true };

    expect(toGoogleSignUpRequest({ values, asksName: true })).toEqual({
      name: 'Jade Morel',
      workspace_name: 'Atelier Morel',
      accept_terms: true,
    });
  });
});
