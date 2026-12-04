import { describe, expect, it } from 'vitest';

import { buildSessionResponse } from '../../../test/session';
import { toReconnectValues } from './utils';

/** User and workspace of the demo session. */
const { user, workspace } = buildSessionResponse();

describe('toReconnectValues', () => {
  it('takes the address and the choice to stay signed in, with an empty password', () => {
    expect(toReconnectValues({ user, workspace, remember: true })).toEqual({
      email: 'camille@maisonlumen.fr',
      password: '',
      remember: true,
    });
  });

  it('does not stay signed in when the session did not', () => {
    expect(toReconnectValues({ user, workspace, remember: false }).remember).toBe(false);
  });

  it.each([undefined, null])('gives an empty form for %j', (expiredSession) => {
    expect(toReconnectValues(expiredSession)).toEqual({ email: '', password: '', remember: false });
  });

  it('does not stay signed in on a choice that is not a boolean', () => {
    const remember = 'true' as unknown as boolean;

    expect(toReconnectValues({ user, workspace, remember }).remember).toBe(false);
  });
});
