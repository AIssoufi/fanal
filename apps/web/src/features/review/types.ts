import type { DECISION_OUTCOMES } from './constants/decision';

/** Decision of an admin on a post that waits for a review. */
export type ReviewVerdict = 'approved' | 'changes_requested';

/** What the failure of a decision means for the admin, from `toDecisionOutcome`. */
export type DecisionOutcome = (typeof DECISION_OUTCOMES)[keyof typeof DECISION_OUTCOMES];

/** Why « Annuler ma décision » came too late, as the box « Trop tard pour annuler » tells it. */
export interface CancelRefusal {
  /** Sentence of the box, such as « La date prévue de la publication est passée. … ». */
  text: string;
  /**
   * Whether the planned date of an approved post passed: it went out or failed, and the box then
   * offers to see it instead of the dashboard.
   */
  isPastDate: boolean;
}
