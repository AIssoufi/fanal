import type { CARD_HEADING_TAGS, CARD_TONES } from './constants';

/** Tone of a card, one of {@link CARD_TONES}. */
export type CardTone = (typeof CARD_TONES)[number];

/** Level of a card title, a key of {@link CARD_HEADING_TAGS}. */
export type CardHeadingLevel = keyof typeof CARD_HEADING_TAGS;

/** Heading element of a card title. */
export type CardHeadingTag = (typeof CARD_HEADING_TAGS)[CardHeadingLevel];
