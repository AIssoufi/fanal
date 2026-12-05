import type { PostEventResponse, ProblemIssue } from '../../api/types';

/** State of the mocks of the reviews: the history that requests wrote, by post. */
export interface MockReviewsState {
  /**
   * Events written through the mocks, by id of post, the oldest first: a submission or a
   * decision. A post without any keeps those of its seed.
   */
  events: Map<string, PostEventResponse[]>;
}

/**
 * Comment of a decision, read from the body of its request as the API reads it: the comment,
 * none for an approval without one, or what is wrong with it.
 */
export type MockReviewComment =
  { comment: string | null; issues?: never } | { comment?: never; issues: ProblemIssue[] };
