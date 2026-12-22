/** Day of the sentence of "Programmation": "jeudi 10 décembre" (Main mockup). */
export const SCHEDULE_DAY_FORMAT = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
} as const satisfies Intl.DateTimeFormatOptions;

/** Day of the preview of a scheduled post: "10 déc." (Main mockup). */
export const PREVIEW_DAY_FORMAT = {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
} as const satisfies Intl.DateTimeFormatOptions;

/** Separator of the hours and the minutes, as the mockups write a time: "09 h 30". */
export const HOUR_SEPARATOR = ' h ';

/** Digits of the hours and the minutes of a written time: "09 h 05". */
export const TIME_DIGITS = 2;

/** What follows « Créneaux habituels », before the slots (MobileCompose mockup). */
export const USUAL_SLOTS_SEPARATOR = '\u00a0: ';

/** What sets two usual slots apart: « 09 h 30, 12 h 00 ». */
export const USUAL_SLOT_LIST_SEPARATOR = ', ';

/** Day of the « Programmation » button of a phone, « jeudi 10 déc. » (MobileCompose mockup). */
export const SHORT_SCHEDULE_DAY_FORMAT = {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
} as const satisfies Intl.DateTimeFormatOptions;
