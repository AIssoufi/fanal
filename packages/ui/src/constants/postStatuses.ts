/**
 * State of a post that the design system draws: the StatusPill README covers the first three, and
 * the failure screen of the PublishFailed mockup brings the failed one, which the calendar shows.
 * The other states of the API (to review, changes requested) come with their screens.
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
