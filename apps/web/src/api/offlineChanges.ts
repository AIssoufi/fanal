import type { MutationCache, MutationCacheNotifyEvent } from '@tanstack/react-query';

/** Changes made while offline, as {@link createOfflineChangesTracker} counts them. */
export interface OfflineChangesSnapshot {
  /** Changes made offline that the API has not saved yet: waiting, or leaving. */
  pendingCount: number;
  /** Changes made offline that the API saved since the count was last reset. */
  syncedCount: number;
}

/** Counter of the changes made offline, to read with `useSyncExternalStore`. */
export interface OfflineChangesTracker {
  /** Starts following the changes; returns the function that stops it. */
  subscribe: (onChange: () => void) => () => void;
  /** Gives the current counts, the same object as long as they do not change. */
  getSnapshot: () => OfflineChangesSnapshot;
  /** Forgets the saved changes, once the user was told about them. */
  resetSyncedCount: () => void;
}

/** Counts of a tracker that has seen no change yet. */
const NO_OFFLINE_CHANGES: OfflineChangesSnapshot = { pendingCount: 0, syncedCount: 0 };

/**
 * Counts the changes (mutations) made while offline: TanStack Query pauses them, then sends them
 * once the network is back. A paused change is pending until the API saves it, which makes it
 * synced, or refuses it, which drops it from the count. It follows the cache only while someone
 * listens, and then starts from the changes paused at that moment.
 *
 * @param mutationCache Cache of the changes of the query client.
 * @returns The tracker.
 */
export function createOfflineChangesTracker(mutationCache: MutationCache): OfflineChangesTracker {
  const pendingIds = new Set<number>();
  const listeners = new Set<() => void>();
  let syncedCount = 0;
  let snapshot = NO_OFFLINE_CHANGES;
  let stopFollowingCache: (() => void) | undefined;

  /** Shares the new counts with the listeners, when they changed. */
  const publish = (): void => {
    const hasChanged =
      snapshot.pendingCount !== pendingIds.size || snapshot.syncedCount !== syncedCount;
    if (!hasChanged) {
      return;
    }
    snapshot = { pendingCount: pendingIds.size, syncedCount };
    listeners.forEach((listener) => {
      listener();
    });
  };

  /** Follows a change of the cache: paused, then saved or refused, or removed. */
  const onCacheEvent = (event: MutationCacheNotifyEvent): void => {
    // Typed as possibly missing for some events of the observers: there is nothing to follow.
    const mutation: MutationCacheNotifyEvent['mutation'] | undefined = event.mutation;
    if (mutation === undefined) {
      return;
    }
    const { mutationId, state } = mutation;
    const isTracked = pendingIds.has(mutationId);
    if (event.type === 'removed') {
      pendingIds.delete(mutationId);
    } else if (state.isPaused) {
      pendingIds.add(mutationId);
    } else if (isTracked && state.status === 'success') {
      pendingIds.delete(mutationId);
      syncedCount += 1;
    } else if (isTracked && state.status === 'error') {
      pendingIds.delete(mutationId);
    }
    publish();
  };

  /** Starts from the changes paused now, then follows the cache. */
  const startFollowingCache = (): void => {
    mutationCache
      .getAll()
      .filter((mutation) => mutation.state.isPaused)
      .forEach((mutation) => pendingIds.add(mutation.mutationId));
    stopFollowingCache = mutationCache.subscribe(onCacheEvent);
    publish();
  };

  return {
    subscribe: (onChange) => {
      listeners.add(onChange);
      if (stopFollowingCache === undefined) {
        startFollowingCache();
      }
      return () => {
        listeners.delete(onChange);
        if (listeners.size > 0) {
          return;
        }
        stopFollowingCache?.();
        stopFollowingCache = undefined;
        pendingIds.clear();
        syncedCount = 0;
        snapshot = NO_OFFLINE_CHANGES;
      };
    },
    getSnapshot: () => snapshot,
    resetSyncedCount: () => {
      syncedCount = 0;
      publish();
    },
  };
}
