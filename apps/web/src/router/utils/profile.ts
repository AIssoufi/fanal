import { ACCOUNT_DELETION_OUTCOMES } from '../constants';
import type { AccountDeletionOutcome, ProfileSearch } from '../types';

/**
 * Tells whether a value is an outcome of the proof with Google of a deletion that the API writes.
 *
 * @param value Value of `?suppression=` of the profile, of any type.
 * @returns Whether it is one of {@link ACCOUNT_DELETION_OUTCOMES}, as written, in lowercase.
 * @example isAccountDeletionOutcome('autre-compte') // true
 */
export function isAccountDeletionOutcome(value: unknown): value is AccountDeletionOutcome {
  return ACCOUNT_DELETION_OUTCOMES.some((outcome) => outcome === value);
}

/**
 * Reads the search parameters of the profile from the address, keeping only an outcome that the
 * API writes.
 *
 * The router merges the search parameters that a route validates over those of the address as
 * they came: a refused `suppression` would stay unless the result sets it, so it is always there,
 * `undefined` when missing or refused.
 *
 * @param search Search parameters of the address, as the router parses them.
 * @returns The outcome of the proof with Google, `undefined` when missing or refused.
 * @example parseProfileSearch({ suppression: 'confirme' }) // { suppression: 'confirme' }
 */
export function parseProfileSearch(search: Record<string, unknown>): ProfileSearch {
  const { suppression } = search;
  return { suppression: isAccountDeletionOutcome(suppression) ? suppression : undefined };
}
