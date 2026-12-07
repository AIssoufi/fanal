import { describe, expect, it } from 'vitest';

import { isGoogleSignInFailure } from './googleSignIn';

describe('isGoogleSignInFailure', () => {
  it.each(['refus', 'expire', 'compte-inconnu', 'sans-espace', 'indisponible', 'erreur'])(
    'knows the reason %j of the API',
    (reason) => {
      expect(isGoogleSignInFailure(reason)).toBe(true);
    },
  );

  it.each([
    ['a reason in capitals', 'REFUS'],
    ['a reason with blanks', ' refus'],
    ['an unknown reason', 'access_denied'],
    ['an empty value', ''],
    ['a number', 1],
    ['a list', ['refus']],
    ['null', null],
    ['nothing', undefined],
    ['a key of every object', 'constructor'],
  ])('refuses %s', (_case, value) => {
    expect(isGoogleSignInFailure(value)).toBe(false);
  });
});
