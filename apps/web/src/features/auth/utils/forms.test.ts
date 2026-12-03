import { describe, expect, it } from 'vitest';

import { SIGNUP_DEFAULT_VALUES } from '../constants/forms';
import { getSignupBlocker, toSignUpRequest } from './forms';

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
