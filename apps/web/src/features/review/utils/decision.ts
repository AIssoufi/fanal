import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import { REVIEW_TEXTS } from '../constants/texts';
import { DECISION_OUTCOMES } from '../constants/decision';
import type { DecisionOutcome, ReviewVerdict } from '../types';

/**
 * Tells what the failure of a decision means for the admin.
 *
 * @param error Error of `approvePost` or `requestPostChanges`.
 * @returns `decided` when the post waits for no review any more, as when another admin decided
 *   first or it is gone, `pastDate` when its date passed meanwhile, `notReady` when it cannot go
 *   out as it is, `commentRefused` when the API refuses the comment, `failed` otherwise, such as a
 *   lost connection or a server error.
 */
export function toDecisionOutcome(error: unknown): DecisionOutcome {
  if (!(error instanceof ApiError)) {
    return DECISION_OUTCOMES.failed;
  }
  const code = getProblemCode(error);
  const isGone = code === 'post-not-pending-review' || code === 'post-not-found';
  if (isGone) {
    return DECISION_OUTCOMES.decided;
  }
  if (code !== 'invalid-request') {
    return DECISION_OUTCOMES.failed;
  }
  const issues = error.problem?.errors ?? [];
  if (issues.some(({ field }) => field === 'comment')) {
    return DECISION_OUTCOMES.commentRefused;
  }
  const isPastDate = issues.some(({ code: issue }) => issue === 'past_date');
  return isPastDate ? DECISION_OUTCOMES.pastDate : DECISION_OUTCOMES.notReady;
}

/** Parameters of {@link getDecisionTexts}. */
export interface GetDecisionTextsParams {
  /** Decision made. */
  verdict: ReviewVerdict;
  /** First name of the member who submitted the post, missing once they deleted their account. */
  firstName: string | undefined;
  /** When the post goes out, such as « le jeudi 10 décembre à 09 h 30 », possibly missing. */
  plannedOn: string | undefined;
}

/** Title and text of a decision made, from the Review mockup. */
export interface DecisionTexts {
  /** « Publication validée » or « Modifications demandées ». */
  title: string;
  /** What happens next. */
  text: string;
}

/**
 * Writes the outcome of a decision, as the Review mockup does once the admin decided.
 *
 * @param params The decision, the first name of the member it goes to and the planned date.
 * @returns « Publication validée » with « Elle partira le jeudi 10 décembre à 09 h 30. Un e-mail
 *   prévient Hugo. », or « Modifications demandées » with « Hugo reçoit votre commentaire. … ». No
 *   one receives an e-mail once that member deleted their account, and the text says so.
 */
export function getDecisionTexts({
  verdict,
  firstName,
  plannedOn,
}: GetDecisionTextsParams): DecisionTexts {
  if (verdict === 'approved') {
    const goesOut = plannedOn
      ? `${REVIEW_TEXTS.goesOut} ${plannedOn}.`
      : REVIEW_TEXTS.goesOutAtPlannedTime;
    const email = firstName ? `${REVIEW_TEXTS.emailWarns} ${firstName}.` : REVIEW_TEXTS.noEmail;
    return { title: REVIEW_TEXTS.approvedTitle, text: `${goesOut} ${email}` };
  }
  return {
    title: REVIEW_TEXTS.changesTitle,
    text: firstName
      ? `${firstName} ${REVIEW_TEXTS.receivesComment} ${REVIEW_TEXTS.backToDrafts}`
      : REVIEW_TEXTS.backToTeamDrafts,
  };
}

/**
 * Writes the label of the comment, for the member whom the decision goes to.
 *
 * @param firstName Their first name, missing once they deleted their account.
 * @returns « Commentaire pour Hugo », or « Commentaire » when no one receives it.
 */
export function getCommentLabel(firstName: string | undefined): string {
  return firstName ? `${REVIEW_TEXTS.commentFor} ${firstName}` : REVIEW_TEXTS.comment;
}

/**
 * Writes the help of the comment, which tells where the post goes when no one receives it.
 *
 * @param firstName First name of the member whom the decision goes to, missing once they deleted
 *   their account.
 * @returns « La publication revient dans les brouillons de l’espace. … », or `undefined` for a
 *   member who receives the comment.
 */
export function getCommentHint(firstName: string | undefined): string | undefined {
  return firstName ? undefined : REVIEW_TEXTS.backToTeamDrafts;
}

/**
 * Writes what a request of changes without a comment lacks.
 *
 * @param firstName First name of the member whom the decision goes to, missing once they deleted
 *   their account.
 * @returns « Expliquez à Hugo ce qu’il faut changer. », or « Expliquez ce qu’il faut changer. ».
 */
export function getMissingCommentText(firstName: string | undefined): string {
  return firstName
    ? `${REVIEW_TEXTS.explainTo} ${firstName} ${REVIEW_TEXTS.whatToChange}`
    : REVIEW_TEXTS.explain;
}
