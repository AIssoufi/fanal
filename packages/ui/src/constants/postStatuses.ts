/**
 * State of a post that the design system draws: the StatusPill README covers the first three, and
 * the failure screen of the PublishFailed mockup brings the failed one, which the calendar shows.
 * The states of a review are {@link ReviewStatus}: the status pill writes both, the calendar
 * « À valider » ({@link EventStatus}).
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

/**
 * State of a calendar event: a drawn state of a post, or « À valider » for a dated post that waits
 * for its review, in the colors of the status pill (decisions of 6 December 2026). A post sent
 * back by a review shows as a draft.
 */
export type EventStatus = PostStatus | Extract<ReviewStatus, 'pending_review'>;

/** Label of each state of a calendar event. */
export const EVENT_STATUS_LABELS: Readonly<Record<EventStatus, string>> = {
  ...POST_STATUS_LABELS,
  pending_review: REVIEW_STATUS_LABELS.pending_review,
};

/** Every state of a calendar event, the drawn ones first. */
export const EVENT_STATUSES = Object.keys(EVENT_STATUS_LABELS) as EventStatus[];
