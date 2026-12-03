import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useSyncExternalStore } from 'react';

import {
  createOfflineChangesTracker,
  type OfflineChangesSnapshot,
} from '../../../../../api/offlineChanges';

/** Changes made offline, and how to forget the ones already told. */
export interface OfflineChanges extends OfflineChangesSnapshot {
  /** Forgets the saved changes, once the user was told about them. */
  resetSyncedCount: () => void;
}

/**
 * Counts the changes made offline in the data layer: the ones still to send, and the ones the
 * API saved since the count was last reset. Renders again when a count changes.
 *
 * @returns The counts, and the function that forgets the saved changes.
 */
export function useOfflineChanges(): OfflineChanges {
  const queryClient = useQueryClient();
  const tracker = useMemo(
    () => createOfflineChangesTracker(queryClient.getMutationCache()),
    [queryClient],
  );
  const snapshot = useSyncExternalStore(
    tracker.subscribe,
    tracker.getSnapshot,
    tracker.getSnapshot,
  );
  return { ...snapshot, resetSyncedCount: tracker.resetSyncedCount };
}
