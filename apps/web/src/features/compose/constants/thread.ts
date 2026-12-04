import type { Network } from '../../../api/types';

/** Most messages of a thread, its text included: the API takes 24 next messages. */
export const THREAD_MAX_MESSAGES = 25;

/**
 * Network that the counters of a thread count for: X publishes the messages one after the other,
 * and the Thread mockup counts them against its 280 characters.
 */
export const THREAD_NETWORK: Network = 'x';

/** Rank of the first message of a thread, the text of the post: "Message principal". */
export const MAIN_MESSAGE_INDEX = 0;
