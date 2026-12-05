import type { DECISION_OUTCOMES } from './constants/decision';

/** Decision of an admin on a post that waits for a review. */
export type ReviewVerdict = 'approved' | 'changes_requested';

/** What the failure of a decision means for the admin, from `toDecisionOutcome`. */
export type DecisionOutcome = (typeof DECISION_OUTCOMES)[keyof typeof DECISION_OUTCOMES];

/** Why « Annuler ma décision » came too late, as the box « Trop tard pour annuler » tells it. */
export interface CancelRefusal {
  /** Sentence of the box, such as « La publication est partie le jeudi 10 décembre à 09 h 30. … ». */
  text: string;
  /** Whether the post went out, which the box then offers to see instead of the dashboard. */
  isSent: boolean;
}
