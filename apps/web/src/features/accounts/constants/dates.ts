/** Format of the month of « Publiées en déc. », in the language of the app. */
export const SHORT_MONTH_FORMAT: Intl.DateTimeFormatOptions = { month: 'short' };

/**
 * Days before the end of its token from which an account asks to be reconnected. The Accounts
 * mockup shows an account that expires in 5 days.
 */
export const EXPIRY_WARNING_DAYS = 7;

/** Format of a day with its month, such as « 31 décembre », in the language of the app. */
export const DAY_MONTH_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };

/** Format of a day alone, such as « 17 », before another day of the same month. */
export const DAY_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric' };
