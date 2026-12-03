/** Tones of a card: `default` for page sections, `nav` for the dark "Conseil" insets. */
export const CARD_TONES = ['default', 'nav'] as const;

/** Heading element of each title level: `2` under the page title, `3` inside a section. */
export const CARD_HEADING_TAGS = { 2: 'h2', 3: 'h3' } as const;

/** Level of a card title when none, or an unknown one, is given: right under the page title. */
export const DEFAULT_HEADING_LEVEL = 2;
