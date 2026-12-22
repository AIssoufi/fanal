/** Why the API refuses a move for good, by the code of its problem. */
export const MOVE_REFUSAL_CODES = {
  'post-changed': 'changed',
  'post-already-sent': 'sent',
  'post-move-failed-post': 'failed',
  'role-not-allowed': 'role',
  'post-move-admin-only': 'adminOnly',
  'post-move-review-required': 'reviewRequired',
} as const;

/** Code of the refused value of a date that is not ahead. */
export const PAST_DATE_CODE = 'past_date';

/** Length of the year of a day, `YYYY`. */
export const YEAR_LENGTH = 4;
