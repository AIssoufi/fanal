import { getFirstName } from '../../../../utils/names';
import { useUserName } from '../useUserName/useUserName';

/**
 * Gives the first name of the signed-in user, to greet them, and follows the session as it opens
 * and ends.
 *
 * @returns « Camille », or `undefined` without a session or a name.
 */
export function useUserFirstName(): string | undefined {
  return getFirstName(useUserName());
}
