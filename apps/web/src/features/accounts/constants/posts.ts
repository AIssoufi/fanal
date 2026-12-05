import type { PostStatus } from '../../../api/types';

/**
 * Statuses of the posts still to go out, which an account that expires would stop: the drafts,
 * the posts in review and the scheduled ones.
 */
export const UPCOMING_STATUSES: readonly PostStatus[] = [
  'draft',
  'pending_review',
  'changes_requested',
  'scheduled',
];

/** Most planned days that the Reconnect dialog names one by one; beyond, it gives the first and the last. */
export const MAX_LISTED_DAYS = 3;
