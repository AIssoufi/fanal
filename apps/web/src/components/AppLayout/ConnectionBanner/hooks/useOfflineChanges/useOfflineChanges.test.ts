import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { createQueryWrapper, createTestQueryClient, startChange } from '../../../../../test/query';
import { useOfflineChanges } from './useOfflineChanges';

/**
 * Renders the hook inside a data layer of its own.
 *
 * @returns The render result and the query client.
 */
function renderOfflineChanges() {
  const queryClient = createTestQueryClient();
  const view = renderHook(() => useOfflineChanges(), {
    wrapper: createQueryWrapper(queryClient),
  });
  return { queryClient, ...view };
}

/**
 * Makes a change offline, then puts the network back and waits for the API to save it.
 *
 * @param queryClient Client that holds the change.
 */
async function changeOfflineThenSync(queryClient: QueryClient): Promise<void> {
  let saved: Promise<unknown> = Promise.resolve();
  act(() => {
    onlineManager.setOnline(false);
    saved = startChange({ queryClient });
  });
  act(() => {
    onlineManager.setOnline(true);
  });
  await act(async () => {
    await saved;
  });
}

describe('useOfflineChanges', () => {
  it('counts nothing at first', () => {
    const { result } = renderOfflineChanges();

    expect(result.current).toMatchObject({ pendingCount: 0, syncedCount: 0 });
  });

  it('counts a change made offline as pending', () => {
    const { result, queryClient } = renderOfflineChanges();

    act(() => {
      onlineManager.setOnline(false);
      void startChange({ queryClient });
    });

    expect(result.current).toMatchObject({ pendingCount: 1, syncedCount: 0 });
  });

  it('counts it as synced once the network is back and the API saved it', async () => {
    const { result, queryClient } = renderOfflineChanges();

    await changeOfflineThenSync(queryClient);

    expect(result.current).toMatchObject({ pendingCount: 0, syncedCount: 1 });
  });

  it('forgets the saved changes once told', async () => {
    const { result, queryClient } = renderOfflineChanges();
    await changeOfflineThenSync(queryClient);

    act(() => {
      result.current.resetSyncedCount();
    });

    expect(result.current).toMatchObject({ pendingCount: 0, syncedCount: 0 });
  });

  it('stops following the changes once unmounted', () => {
    const { queryClient, unmount } = renderOfflineChanges();
    const cache = queryClient.getMutationCache();
    expect(cache.hasListeners()).toBe(true);

    unmount();

    expect(cache.hasListeners()).toBe(false);
  });
});
