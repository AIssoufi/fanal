import type { DECISION_OUTCOMES } from './constants/decision';

/** Decision of an admin on a post that waits for a review. */
export type ReviewVerdict = 'approved' | 'changes_requested';

/** What the failure of a decision means for the admin, from `toDecisionOutcome`. */
export type DecisionOutcome = (typeof DECISION_OUTCOMES)[keyof typeof DECISION_OUTCOMES];
