import { TOOLBAR_TEXTS } from '../../../constants/texts';

/**
 * Buttons of the formatting of the text, with the glyph that each draws (Main mockup). They stay
 * disabled while the behavior is to define: the networks publish plain text (à valider par
 * Adam).
 */
export const FORMAT_BUTTONS = [
  { format: 'bold', label: TOOLBAR_TEXTS.bold, glyph: 'B' },
  { format: 'italic', label: TOOLBAR_TEXTS.italic, glyph: 'I' },
  { format: 'underline', label: TOOLBAR_TEXTS.underline, glyph: 'U' },
] as const;
