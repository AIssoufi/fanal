import { onlineManager } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestQueryClient, settleTestQueryClients, startChange } from './query';

/** Timer of the environment, kept before any test turns the fake timers on. */
const realSetTimeout = globalThis.setTimeout.bind(globalThis);

/** Time the API of these tests takes to answer. */
const ANSWER_DELAY_MS = 20;

/** Limit that a request still on its way reaches. */
const SHORT_TIMEOUT_MS = 20;

/** Limit longer than the timeout of a Vitest test: a test that waited for it would fail. */
const LONG_TIMEOUT_MS = 60_000;

/** Answer of the API in these tests. */
const ANSWER = 'answer';

/** Key of the read of these tests. */
const READ_KEY = ['settle-test-read'];

/**
 * Answers as the API would, a moment later, on the real timer.
 *
 * @returns The answer, once the delay has passed.
 */
function answerLater(): Promise<string> {
  return new Promise((resolve) => {
    realSetTimeout(() => {
      resolve(ANSWER);
    }, ANSWER_DELAY_MS);
  });
}

/**
 * Never answers, as a request that a test leaves unanswered on purpose.
 *
 * @returns A promise that never settles.
 */
function neverAnswer(): Promise<string> {
  return new Promise(() => undefined);
}

/**
 * Waits for the API of these tests to have answered, on the real timer.
 *
 * @returns A promise that settles once an answer would have come.
 */
function waitForAnAnswer(): Promise<void> {
  return new Promise((resolve) => {
    realSetTimeout(resolve, ANSWER_DELAY_MS * 2);
  });
}

describe('settleTestQueryClients', () => {
  it('returns at once when no request is on its way', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(READ_KEY, ANSWER);

    await settleTestQueryClients({ timeoutMs: LONG_TIMEOUT_MS });

    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it('returns at once when no client was created', async () => {
    await expect(settleTestQueryClients({ timeoutMs: LONG_TIMEOUT_MS })).resolves.toBeUndefined();
  });

  it('waits for a read on its way to get its answer, then empties the client', async () => {
    const queryClient = createTestQueryClient();
    const onAnswer = vi.fn();
    void queryClient.query({ queryKey: READ_KEY, queryFn: answerLater }).then(onAnswer);

    await settleTestQueryClients({ timeoutMs: LONG_TIMEOUT_MS });

    expect(onAnswer).toHaveBeenCalledWith(ANSWER);
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it('waits for the new try of a read that failed', async () => {
    const queryClient = createTestQueryClient();
    const read = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('network'))
      .mockImplementation(answerLater);
    const onAnswer = vi.fn();
    void queryClient.query({ queryKey: READ_KEY, queryFn: read }).then(onAnswer);

    await settleTestQueryClients({ timeoutMs: LONG_TIMEOUT_MS });

    expect(read).toHaveBeenCalledTimes(2);
    expect(onAnswer).toHaveBeenCalledWith(ANSWER);
  });

  it('waits for a change on its way to be saved, then empties the client', async () => {
    const queryClient = createTestQueryClient();
    const onSaved = vi.fn();
    void startChange({ queryClient, send: answerLater }).then(onSaved);

    await settleTestQueryClients({ timeoutMs: LONG_TIMEOUT_MS });

    expect(onSaved).toHaveBeenCalledWith(ANSWER);
    expect(queryClient.getMutationCache().getAll()).toHaveLength(0);
  });

  it('waits for every client of the test', async () => {
    const idleClient = createTestQueryClient();
    const readingClient = createTestQueryClient();
    idleClient.setQueryData(READ_KEY, ANSWER);
    const onAnswer = vi.fn();
    void readingClient.query({ queryKey: READ_KEY, queryFn: answerLater }).then(onAnswer);

    await settleTestQueryClients({ timeoutMs: LONG_TIMEOUT_MS });

    expect(onAnswer).toHaveBeenCalledWith(ANSWER);
    expect(idleClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it('drops a change paused offline without waiting, so that the network coming back does not send it', async () => {
    const queryClient = createTestQueryClient();
    queryClient.mount();
    onlineManager.setOnline(false);
    const send = vi.fn(answerLater);
    void startChange({ queryClient, send });

    await settleTestQueryClients({ timeoutMs: LONG_TIMEOUT_MS });
    onlineManager.setOnline(true);
    await waitForAnAnswer();

    expect(send).not.toHaveBeenCalled();
    queryClient.unmount();
  });

  it('stops at its limit for a read that never gets its answer, and stops that read', async () => {
    const queryClient = createTestQueryClient();
    void queryClient.query({ queryKey: READ_KEY, queryFn: neverAnswer }).catch(() => undefined);

    await settleTestQueryClients({ timeoutMs: SHORT_TIMEOUT_MS });

    expect(queryClient.isFetching()).toBe(0);
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it.each([0, -1, Number.NaN])('waits for nothing with a limit of %s', async (timeoutMs) => {
    const queryClient = createTestQueryClient();
    void queryClient.query({ queryKey: READ_KEY, queryFn: neverAnswer }).catch(() => undefined);

    await settleTestQueryClients({ timeoutMs });

    expect(queryClient.isFetching()).toBe(0);
  });

  it('leaves alone a client that an earlier call settled', async () => {
    const queryClient = createTestQueryClient();
    await settleTestQueryClients();
    void queryClient.query({ queryKey: READ_KEY, queryFn: neverAnswer }).catch(() => undefined);

    await settleTestQueryClients({ timeoutMs: LONG_TIMEOUT_MS });

    expect(queryClient.isFetching()).toBe(1);
    queryClient.clear();
  });

  describe('with the fake timers of Vitest on', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('waits for a read on its way on the real timer', async () => {
      const queryClient = createTestQueryClient();
      const onAnswer = vi.fn();
      void queryClient.query({ queryKey: READ_KEY, queryFn: answerLater }).then(onAnswer);

      await settleTestQueryClients({ timeoutMs: LONG_TIMEOUT_MS });

      expect(onAnswer).toHaveBeenCalledWith(ANSWER);
    });

    it('stops at its limit on the real clock', async () => {
      const queryClient = createTestQueryClient();
      void queryClient.query({ queryKey: READ_KEY, queryFn: neverAnswer }).catch(() => undefined);

      await settleTestQueryClients({ timeoutMs: SHORT_TIMEOUT_MS });

      expect(queryClient.isFetching()).toBe(0);
    });
  });
});
