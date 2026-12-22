import { CONFLICT_STATUS, NOT_FOUND_STATUS } from '../../../api/constants';

/** Status of the answer to a member who may not move the post, such as a new viewer. */
export const FORBIDDEN_STATUS = 403;

/** Statuses of the answers that tell that the post, or the right to move it, changed. */
export const CHANGED_STATUSES: readonly number[] = [
  FORBIDDEN_STATUS,
  NOT_FOUND_STATUS,
  CONFLICT_STATUS,
];

/** Code of the refusal of a post that is published or being sent. */
export const ALREADY_SENT_CODE = 'post-already-sent';

/** Code of the refused value of a date that is not ahead. */
export const PAST_DATE_CODE = 'past_date';

/** Length of the year of a day, `YYYY`. */
export const YEAR_LENGTH = 4;
