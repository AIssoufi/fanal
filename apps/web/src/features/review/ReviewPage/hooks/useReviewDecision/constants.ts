import { DECISION_OUTCOMES } from '../../../constants/decision';
import { REVIEW_TEXTS } from '../../../constants/texts';
import type { DecisionOutcome } from '../../../types';

/**
 * Messages of the outcomes of a refused decision that only inform the admin; any other outcome
 * offers to try again, or asks the comment again.
 */
export const INFO_MESSAGES: Partial<Record<DecisionOutcome, string>> = {
  [DECISION_OUTCOMES.decided]: REVIEW_TEXTS.alreadyDecided,
  [DECISION_OUTCOMES.pastDate]: REVIEW_TEXTS.pastDate,
  [DECISION_OUTCOMES.notReady]: REVIEW_TEXTS.notReady,
};
