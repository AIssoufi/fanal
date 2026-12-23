import { DECISION_OUTCOMES } from '../../constants/decision';
import { REVIEW_TEXTS } from '../../constants/texts';
import type { DecisionOutcome } from '../../types';
import { INFO_MESSAGES } from './constants';

/** Parameters of {@link getInfoMessage}. */
export interface GetInfoMessageParams {
  /** Outcome of the refused decision. */
  outcome: DecisionOutcome;
  /** Name of the member who submitted the post; missing once they deleted their account. */
  submitterName?: string;
}

/**
 * Gives the message of a refused decision that only informs the admin, as
 * `docs/maquettes/textes.md` validates it: a past date names the member who chooses a new one.
 *
 * @returns The message, or `undefined` for an outcome that offers to try again instead.
 * @example
 * getInfoMessage({ outcome: 'pastDate', submitterName: 'Hugo Martin' });
 * // 'Sa date prévue est passée. Demandez des modifications pour que Hugo Martin choisisse une nouvelle date.'
 */
export function getInfoMessage({
  outcome,
  submitterName,
}: GetInfoMessageParams): string | undefined {
  if (outcome !== DECISION_OUTCOMES.pastDate) {
    return INFO_MESSAGES[outcome];
  }
  const name = submitterName?.trim() ?? '';
  return name === ''
    ? REVIEW_TEXTS.pastDateWithoutAuthor
    : `${REVIEW_TEXTS.pastDateStart} ${name} ${REVIEW_TEXTS.pastDateEnd}`;
}
