import { TOOLBAR_TEXTS } from '../../../constants/texts';

/** Glyph of "Ajouter un hashtag" (Main mockup). */
export const HASHTAG_GLYPH = '#';

/** Glyph of "Mentionner un compte" (Main mockup). */
export const MENTION_GLYPH = '@';

/** Hashtags of the team that the panel « Hashtags » shows, the most used first (Main mockup). */
export const HASHTAG_PANEL_COUNT = 6;

/** Accounts to mention that the panel « Mentionner un compte » shows at most. */
export const MENTION_PANEL_COUNT = 6;

/** Most characters of the search of an account to mention, as the API allows. */
export const MENTION_QUERY_MAX_LENGTH = 100;

/**
 * Buttons of the formatting of the text, with the glyph that each draws (Main mockup). They stay
 * unavailable, since the networks publish plain text: Adam's choice of December 4, 2026.
 */
export const FORMAT_BUTTONS = [
  { format: 'bold', label: TOOLBAR_TEXTS.bold, glyph: 'B' },
  { format: 'italic', label: TOOLBAR_TEXTS.italic, glyph: 'I' },
  { format: 'underline', label: TOOLBAR_TEXTS.underline, glyph: 'U' },
] as const;
