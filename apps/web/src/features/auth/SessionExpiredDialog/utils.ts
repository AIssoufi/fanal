import type { ExpiredSession } from '../../../api/session/types';
import type { LoginFormValues } from '../types';

/**
 * Gives the values of the form of the session expired dialog: the address and the choice to stay
 * signed in of the expired session, and an empty password. Without a session, the form is empty,
 * so that no password stays in memory once the dialog closes.
 *
 * @param expiredSession Session that expired, or nothing once the dialog closes.
 * @returns The values to open the form with.
 * @example toReconnectValues(expiredSession) // { email: 'camille@…', password: '', … }
 */
export function toReconnectValues(
  expiredSession: ExpiredSession | null | undefined,
): LoginFormValues {
  return {
    email: expiredSession?.user.email ?? '',
    password: '',
    remember: expiredSession?.remember === true,
  };
}
