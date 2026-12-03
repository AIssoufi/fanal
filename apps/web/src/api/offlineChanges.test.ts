import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestQueryClient, startChange } from '../test/query';
import { createOfflineChangesTracker, type OfflineChangesTracker } from './offlineChanges';

/** Error of a change that the API refuses. */
const REFUSED = new Error('Refused');

/**
 * Puts the data layer back online, then waits for the paused changes to settle.
 *
 * @param queryClient Client whose changes leave.
 */
async function goOnlineAndSync(queryClient: QueryClient): Promise<void> {
  onlineManager.setOnline(true);
  await vi.waitFor(() => {
    expect(queryClient.isMutating()).toBe(0);
  });
}

describe('createOfflineChangesTracker', () => {
  let queryClient: QueryClient;
  let tracker: OfflineChangesTracker;
  let stopListening: () => void;
  const onChange = vi.fn();

  beforeEach(() => {
    queryClient = createTestQueryClient();
    queryClient.mount();
    tracker = createOfflineChangesTracker(queryClient.getMutationCache());
    stopListening = tracker.subscribe(onChange);
  });

  afterEach(() => {
    stopListening();
    queryClient.unmount();
    onChange.mockReset();
  });

  it('counts nothing at first', () => {
    expect(tracker.getSnapshot()).toEqual({ pendingCount: 0, syncedCount: 0 });
  });

  it('counts the changes made offline as pending', () => {
    onlineManager.setOnline(false);

    void startChange({ queryClient });
    void startChange({ queryClient });

    expect(tracker.getSnapshot()).toEqual({ pendingCount: 2, syncedCount: 0 });
    expect(onChange).toHaveBeenCalled();
  });

  it('counts them as synced once the API saves them', async () => {
    onlineManager.setOnline(false);
    void startChange({ queryClient });
    void startChange({ queryClient });

    await goOnlineAndSync(queryClient);

    expect(tracker.getSnapshot()).toEqual({ pendingCount: 0, syncedCount: 2 });
  });

  it('drops a change that the API refuses', async () => {
    onlineManager.setOnline(false);
    void startChange({ queryClient });
    void startChange({ queryClient, send: () => Promise.reject(REFUSED) });

    await goOnlineAndSync(queryClient);

    expect(tracker.getSnapshot()).toEqual({ pendingCount: 0, syncedCount: 1 });
  });

  it('leaves out the changes made online', async () => {
    void startChange({ queryClient });
    await vi.waitFor(() => {
      expect(queryClient.isMutating()).toBe(0);
    });

    expect(tracker.getSnapshot()).toEqual({ pendingCount: 0, syncedCount: 0 });
  });

  it('forgets a pending change that leaves the cache', () => {
    onlineManager.setOnline(false);
    void startChange({ queryClient });

    queryClient.getMutationCache().clear();

    expect(tracker.getSnapshot()).toEqual({ pendingCount: 0, syncedCount: 0 });
  });

  it('forgets the synced changes once told', async () => {
    onlineManager.setOnline(false);
    void startChange({ queryClient });
    await goOnlineAndSync(queryClient);

    tracker.resetSyncedCount();

    expect(tracker.getSnapshot()).toEqual({ pendingCount: 0, syncedCount: 0 });
  });

  it('gives the same counts object while nothing changes', () => {
    const before = tracker.getSnapshot();

    tracker.resetSyncedCount();

    expect(tracker.getSnapshot()).toBe(before);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('starts from the changes paused before anyone listened', () => {
    stopListening();
    onlineManager.setOnline(false);
    void startChange({ queryClient });
    const lateTracker = createOfflineChangesTracker(queryClient.getMutationCache());

    const stopLate = lateTracker.subscribe(vi.fn());

    expect(lateTracker.getSnapshot()).toEqual({ pendingCount: 1, syncedCount: 0 });
    stopLate();
  });

  it('stops following the cache and starts over once nobody listens', async () => {
    onlineManager.setOnline(false);
    void startChange({ queryClient });
    await goOnlineAndSync(queryClient);

    stopListening();
    const callsBeforeStop = onChange.mock.calls.length;
    onlineManager.setOnline(false);
    void startChange({ queryClient });

    expect(tracker.getSnapshot()).toEqual({ pendingCount: 0, syncedCount: 0 });
    expect(onChange).toHaveBeenCalledTimes(callsBeforeStop);
  });
});
