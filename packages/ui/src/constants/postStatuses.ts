/**
 * State of a post that the design system draws: the StatusPill README covers these three. The
 * other states of the API (to review, changes requested, failed) come with their screens.
 */
export type PostStatus = 'published' | 'scheduled' | 'draft';

/** Label of each state, always written in full: color and dashes only reinforce it. */
export const POST_STATUS_LABELS: Readonly<Record<PostStatus, string>> = {
  published: 'Publiée',
  scheduled: 'Programmée',
  draft: 'Brouillon',
};

/** Every drawn state, in the order of the design system. */
export const POST_STATUSES = Object.keys(POST_STATUS_LABELS) as PostStatus[];
