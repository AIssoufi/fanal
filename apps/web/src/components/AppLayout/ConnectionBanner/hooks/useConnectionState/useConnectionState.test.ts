import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setNetwork } from '../../../../../test/network';
import { createQueryWrapper, createTestQueryClient, startChange } from '../../../../../test/query';
import { RECONNECTED_NOTICE_DURATION_MS } from '../../constants';
import { useConnectionState } from './useConnectionState';

/**
 * Lets the time run.
 *
 * @param ms Milliseconds to let run.
 */
function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/**
 * Renders the hook inside a data layer of its own.
 *
 * @returns The render result and the query client.
 */
function renderConnectionState() {
  const queryClient = createTestQueryClient();
  const view = renderHook(() => useConnectionState(), {
    wrapper: createQueryWrapper(queryClient),
  });
  return { queryClient, ...view };
}

/**
 * Waits for changes to be saved or refused by the API.
 *
 * @param changes Promises of the changes.
 */
async function settle(changes: Promise<unknown>[]): Promise<void> {
  await act(async () => {
    await Promise.all(changes);
  });
}

describe('useConnectionState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows nothing while online', () => {
    const { result } = renderConnectionState();

    expect(result.current).toEqual({ state: 'online', syncedChangeCount: 0 });
  });

  it('starts offline when the app opens without a network', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    const { result } = renderConnectionState();

    expect(result.current).toEqual({ state: 'offline', syncedChangeCount: 0 });
  });

  it('stays offline as long as the network is away', () => {
    const { result } = renderConnectionState();

    setNetwork(false);
    wait(RECONNECTED_NOTICE_DURATION_MS * 3);

    expect(result.current.state).toBe('offline');
  });

  it('tells the network came back, then shows nothing once the notice is over', () => {
    const { result } = renderConnectionState();
    setNetwork(false);

    setNetwork(true);
    expect(result.current).toEqual({ state: 'reconnected', syncedChangeCount: 0 });

    wait(RECONNECTED_NOTICE_DURATION_MS - 1);
    expect(result.current.state).toBe('reconnected');

    wait(1);
    expect(result.current.state).toBe('online');
  });

  it('goes back offline when the network drops during the notice', () => {
    const { result } = renderConnectionState();
    setNetwork(false);
    setNetwork(true);

    setNetwork(false);
    wait(RECONNECTED_NOTICE_DURATION_MS);

    expect(result.current.state).toBe('offline');
  });

  it('gives the full notice again after a second return', () => {
    const { result } = renderConnectionState();
    setNetwork(false);
    setNetwork(true);
    wait(RECONNECTED_NOTICE_DURATION_MS - 1);
    setNetwork(false);
    setNetwork(true);

    wait(RECONNECTED_NOTICE_DURATION_MS - 1);
    expect(result.current.state).toBe('reconnected');

    wait(1);
    expect(result.current.state).toBe('online');
  });

  it('counts the changes made offline and saved once the network is back', async () => {
    const { result, queryClient } = renderConnectionState();
    setNetwork(false);
    const changes = [startChange({ queryClient }), startChange({ queryClient })];

    setNetwork(true);
    await settle(changes);

    expect(result.current).toEqual({ state: 'reconnected', syncedChangeCount: 2 });
  });

  it('keeps the notice while the changes leave, then for the full duration', async () => {
    const { result, queryClient } = renderConnectionState();
    setNetwork(false);
    let saveChange: () => void = () => undefined;
    const answer = new Promise((resolve) => {
      saveChange = () => {
        resolve('saved');
      };
    });
    const change = startChange({ queryClient, send: () => answer });

    setNetwork(true);
    wait(RECONNECTED_NOTICE_DURATION_MS * 2);
    expect(result.current).toEqual({ state: 'reconnected', syncedChangeCount: 0 });

    saveChange();
    await settle([change]);
    expect(result.current).toEqual({ state: 'reconnected', syncedChangeCount: 1 });

    wait(RECONNECTED_NOTICE_DURATION_MS - 1);
    expect(result.current.state).toBe('reconnected');

    wait(1);
    expect(result.current).toEqual({ state: 'online', syncedChangeCount: 0 });
  });

  it('leaves a change refused by the API out of the count', async () => {
    const { result, queryClient } = renderConnectionState();
    setNetwork(false);
    const changes = [
      startChange({ queryClient }),
      startChange({ queryClient, send: () => Promise.reject(new Error('Refused')) }),
    ];

    setNetwork(true);
    await settle(changes);

    expect(result.current).toEqual({ state: 'reconnected', syncedChangeCount: 1 });
  });

  it('counts from zero at the next return', async () => {
    const { result, queryClient } = renderConnectionState();
    setNetwork(false);
    const change = startChange({ queryClient });
    setNetwork(true);
    await settle([change]);
    wait(RECONNECTED_NOTICE_DURATION_MS);

    setNetwork(false);
    setNetwork(true);

    expect(result.current).toEqual({ state: 'reconnected', syncedChangeCount: 0 });
  });
});
