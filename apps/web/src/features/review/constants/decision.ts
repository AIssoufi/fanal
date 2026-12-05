/** What a decision of the Review screen ends in, from `toDecisionOutcome`. */
export const DECISION_OUTCOMES = {
  decided: 'decided',
  pastDate: 'pastDate',
  notReady: 'notReady',
  commentRefused: 'commentRefused',
  failed: 'failed',
} as const;
