import type { PostEventKind, PostStatus } from '../../api/types';

/** Statuses of the posts that an editor whose posts go through a review may submit, as the API. */
export const SUBMITTABLE_STATUSES: readonly PostStatus[] = ['draft', 'changes_requested'];

/** Problems that the routes of the reviews answer, with their status and title, as the API. */
export const MOCK_REVIEW_PROBLEMS = {
  reviewRequired: { status: 403, code: 'review-required', title: 'Review required' },
  reviewNotRequired: { status: 409, code: 'review-not-required', title: 'Review not required' },
  postNotSubmittable: {
    status: 409,
    code: 'post-not-submittable',
    title: 'Post cannot be submitted',
  },
  postNotPendingReview: {
    status: 409,
    code: 'post-not-pending-review',
    title: 'Post waits for no review',
  },
  decisionNotCancellable: {
    status: 409,
    code: 'decision-not-cancellable',
    title: 'Decision cannot be cancelled',
  },
} as const;

/**
 * Status that each decision of a review gives the post, as `DECISION_STATUSES` of the domain of
 * the API; the other events are no decision.
 */
export const MOCK_DECISION_STATUSES: Readonly<Partial<Record<PostEventKind, PostStatus>>> = {
  approved: 'scheduled',
  changes_requested: 'changes_requested',
};
