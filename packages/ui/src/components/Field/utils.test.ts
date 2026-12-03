import { describe, expect, it } from 'vitest';

import { getFieldMessage } from './utils';

const PASSWORD_HINT = '8 caractères minimum';
const PASSWORD_ERROR = 'Le mot de passe doit respecter les trois règles.';

describe('getFieldMessage', () => {
  it('shows the hint when there is no error', () => {
    expect(getFieldMessage({ hint: PASSWORD_HINT })).toEqual({
      isInvalid: false,
      message: PASSWORD_HINT,
    });
  });

  it('shows the error in place of the hint', () => {
    expect(getFieldMessage({ hint: PASSWORD_HINT, error: PASSWORD_ERROR })).toEqual({
      isInvalid: true,
      message: PASSWORD_ERROR,
    });
  });

  it.each(['', '   ', 42, null, {}, true])('ignores the error %j, which is not a text', (error) => {
    expect(getFieldMessage({ hint: PASSWORD_HINT, error })).toEqual({
      isInvalid: false,
      message: PASSWORD_HINT,
    });
  });

  it('shows nothing without hint nor error', () => {
    expect(getFieldMessage({})).toEqual({ isInvalid: false, message: undefined });
    expect(getFieldMessage({ hint: '' })).toEqual({ isInvalid: false, message: undefined });
  });
});
