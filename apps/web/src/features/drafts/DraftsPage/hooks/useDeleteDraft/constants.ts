/** How the deletion of a draft ended, which tells the message to show. */
export const DELETION_OUTCOMES = {
  /** The API deleted the draft. */
  deleted: 'deleted',
  /** Another member deleted it first: it is gone all the same. */
  gone: 'gone',
  /** It left the drafts meanwhile, sent to review or scheduled: it stays. */
  locked: 'locked',
  /** The API could not be reached or failed: the draft may still be there. */
  failed: 'failed',
} as const;

/** One of {@link DELETION_OUTCOMES}. */
export type DeletionOutcome = (typeof DELETION_OUTCOMES)[keyof typeof DELETION_OUTCOMES];
