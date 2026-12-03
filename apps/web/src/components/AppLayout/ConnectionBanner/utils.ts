import { RECONNECTED_MESSAGE, SYNCED_CHANGE_SINGULAR, SYNCED_CHANGES_PLURAL } from './constants';

/**
 * Tells whether a value counts changes that were sent: a whole number above zero.
 *
 * @param value Value to check, possibly not a number.
 * @returns Whether some changes were sent.
 */
function isSyncedChangeCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0;
}

/**
 * Writes the message of the banner shown when the network comes back, with the count of the
 * changes made offline and sent since.
 *
 * @param syncedChangeCount Changes sent since the network came back.
 * @returns The message, without a count when no change was sent or for a value that is not a
 *   count.
 * @example getReconnectedMessage(2) // "De nouveau en ligne. 2 modifications synchronisées."
 */
export function getReconnectedMessage(syncedChangeCount: unknown): string {
  if (!isSyncedChangeCount(syncedChangeCount)) {
    return RECONNECTED_MESSAGE;
  }
  const changes = syncedChangeCount > 1 ? SYNCED_CHANGES_PLURAL : SYNCED_CHANGE_SINGULAR;
  return `${RECONNECTED_MESSAGE} ${String(syncedChangeCount)} ${changes}.`;
}
