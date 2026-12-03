/** Share of the limit past which a count turns to warning: 90 %, from the CharCounter README. */
export const NEAR_LIMIT_RATIO = 0.9;

/** Levels of a character count: under the limit, past 90 % of it, and past the limit. */
export const COUNT_LEVELS = ['ok', 'near', 'over'] as const;

/** Level of a character count, one of {@link COUNT_LEVELS}. */
export type CountLevel = (typeof COUNT_LEVELS)[number];

/** Locale of the numbers of the interface, which groups thousands as "3 000". */
export const NUMBER_LOCALE = 'fr-FR';
