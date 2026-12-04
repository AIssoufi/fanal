/**
 * State of a post that the design system draws: the StatusPill README covers the first three, and
 * the failure screen of the PublishFailed mockup brings the failed one, which the calendar shows.
 * The states of a review are {@link ReviewStatus}, which only the status pill writes.
 */
export type PostStatus = 'published' | 'scheduled' | 'draft' | 'failed';

/** Label of each state, always written in full: color and dashes only reinforce it. */
export const POST_STATUS_LABELS: Readonly<Record<PostStatus, string>> = {
  published: 'Publiée',
  scheduled: 'Programmée',
  draft: 'Brouillon',
  /** « Échec », the state of a failed account in the PublishFailed mockup. */
  failed: 'Échec',
};

/** Every drawn state, in the order of the design system. */
export const POST_STATUSES = Object.keys(POST_STATUS_LABELS) as PostStatus[];

/** State of a post in a review, which the Review mockup writes in its status pill. */
export type ReviewStatus = 'pending_review' | 'changes_requested';

/** Label of each state of a review, word for word from the Review mockup. */
export const REVIEW_STATUS_LABELS: Readonly<Record<ReviewStatus, string>> = {
  pending_review: 'À valider',
  changes_requested: 'Modifications demandées',
};

/** State that a status pill writes: a drawn state of a post, or a state of a review. */
export type PillStatus = PostStatus | ReviewStatus;

/** Label of each state that a status pill writes. */
export const PILL_STATUS_LABELS: Readonly<Record<PillStatus, string>> = {
  ...POST_STATUS_LABELS,
  ...REVIEW_STATUS_LABELS,
};

/** Every state that a status pill writes, the drawn ones first. */
export const PILL_STATUSES = Object.keys(PILL_STATUS_LABELS) as PillStatus[];
