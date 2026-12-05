import type { AccountResponse } from '../../../api/types';
import { formatSlotLabel, normalizeSlots } from '../../accounts/utils/slots';
import { USUAL_SLOT_LIST_SEPARATOR, USUAL_SLOTS_SEPARATOR } from '../constants/schedule';
import { SCHEDULE_TEXTS } from '../constants/texts';

/**
 * Reads the usual slots of an account, which a bad answer of the API may lack.
 *
 * @param account Account of the post.
 * @returns Its slots as they come, or none when they are not a list.
 */
function readSlots(account: AccountResponse): readonly unknown[] {
  const settings: unknown = account.settings;
  const isObject = typeof settings === 'object' && settings !== null;
  const slots: unknown = isObject && 'slots' in settings ? settings.slots : undefined;
  return Array.isArray(slots) ? (slots as readonly unknown[]) : [];
}

/**
 * Gathers the usual slots of the chosen accounts, which the scheduling offers first: sorted, each
 * once, without the values that are not a time.
 *
 * @param accounts The chosen accounts.
 * @returns Their slots, `HH:MM`; none without accounts or slots.
 * @example getUsualSlots([facebook]) // ['09:30', '12:00', '18:00']
 */
export function getUsualSlots(accounts: readonly AccountResponse[]): string[] {
  return normalizeSlots(accounts.flatMap(readSlots));
}

/**
 * Writes the usual slots as the MobileCompose mockup does, under the date and the time.
 *
 * @param slots Usual slots, `HH:MM`.
 * @returns Such as « Créneaux habituels : 09 h 30, 12 h 00, 18 h 00 ».
 * @example formatUsualSlots(['09:30', '18:00']) // 'Créneaux habituels : 09 h 30, 18 h 00'
 */
export function formatUsualSlots(slots: readonly string[]): string {
  const labels = slots.map(formatSlotLabel).join(USUAL_SLOT_LIST_SEPARATOR);
  return `${SCHEDULE_TEXTS.usualSlots}${USUAL_SLOTS_SEPARATOR}${labels}`;
}
