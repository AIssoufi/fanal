import {
  SLOT_LABEL_SEPARATOR,
  SLOT_PATTERN,
  SLOT_SEPARATOR,
  SLOTS_MAX_COUNT,
} from '../constants/settings';
import { ACCOUNT_SETTINGS_TEXTS } from '../constants/texts';

/**
 * Tells whether a value is the time of a slot as the API takes it: `HH:MM` on 24 hours.
 *
 * @param value Value of any type, such as a slot read from the API or typed.
 * @returns Whether it is a slot.
 * @example isSlot('09:30') // true
 * @example isSlot('9:30') // false
 */
export function isSlot(value: unknown): value is string {
  return typeof value === 'string' && SLOT_PATTERN.test(value);
}

/**
 * Gives the slots of an account as the API keeps them: sorted, each once, without the values
 * that are not a time.
 *
 * @param slots Slots of any kind, possibly missing.
 * @returns The slots, sorted.
 * @example normalizeSlots(['18:00', '09:30', '18:00', '25:00']) // ['09:30', '18:00']
 */
export function normalizeSlots(slots: readonly unknown[] = []): string[] {
  return [...new Set(slots.filter(isSlot))].sort();
}

/**
 * Tells whether an account can take one more slot: the API keeps {@link SLOTS_MAX_COUNT} at
 * most.
 *
 * @param slots Slots of the account.
 * @returns Whether « Ajouter un créneau » may add one.
 */
export function canAddSlot(slots: readonly string[] = []): boolean {
  return normalizeSlots(slots).length < SLOTS_MAX_COUNT;
}

/** Parameters of {@link addSlot} and {@link removeSlot}. */
export interface ChangeSlotParams {
  /** Slots of the account. */
  slots?: readonly string[];
  /** Time to add or to remove, `HH:MM`. */
  slot: string;
}

/**
 * Adds a slot to the slots of an account, in their order. A slot already there, a value that is
 * not a time, or a full list leaves them as they are.
 *
 * @param params The slots and the time to add.
 * @returns The slots, sorted, each once.
 * @example addSlot({ slots: ['18:00'], slot: '09:30' }) // ['09:30', '18:00']
 */
export function addSlot({ slots = [], slot }: ChangeSlotParams): string[] {
  const current = normalizeSlots(slots);
  return canAddSlot(current) ? normalizeSlots([...current, slot]) : current;
}

/**
 * Removes a slot from the slots of an account.
 *
 * @param params The slots and the time to remove.
 * @returns The other slots, sorted, each once.
 * @example removeSlot({ slots: ['09:30', '18:00'], slot: '09:30' }) // ['18:00']
 */
export function removeSlot({ slots = [], slot }: ChangeSlotParams): string[] {
  return normalizeSlots(slots).filter((kept) => kept !== slot);
}

/**
 * Writes a slot as the AccountSettings mockup shows it.
 *
 * @param slot Time of the slot, `HH:MM`.
 * @returns Such as « 09 h 30 »; the value as it comes when it is not a time.
 * @example formatSlotLabel('09:30') // '09 h 30'
 */
export function formatSlotLabel(slot: string): string {
  return isSlot(slot) ? slot.replace(SLOT_SEPARATOR, SLOT_LABEL_SEPARATOR) : slot;
}

/**
 * Writes the sentence that takes the place of a new slot once the account has as many as the API
 * keeps.
 *
 * @returns « 12 créneaux au plus. ».
 */
export function formatSlotsLimit(): string {
  return `${String(SLOTS_MAX_COUNT)} ${ACCOUNT_SETTINGS_TEXTS.slotsLimitEnd}`;
}
