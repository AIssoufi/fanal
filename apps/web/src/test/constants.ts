/**
 * Longest wait, after a test, for the reads and changes of its clients to get their answers. The
 * mocks answer within a few milliseconds: only a request that a test leaves unanswered on purpose
 * reaches this limit.
 */
export const SETTLE_TIMEOUT_MS = 1000;

/** Interval between two looks at the clients while they settle after a test. */
export const SETTLE_POLL_MS = 5;
