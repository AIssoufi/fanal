import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style, styleVariants } from '@vanilla-extract/css';

/** Row of the buttons, above the text, on the muted surface of the Main mockup. */
export const toolbar = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[1],
  padding: `${vars.space[1]} ${vars.space[2]}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surfaceMuted,
});

/** Glyph of each formatting button, drawn as the format it applies. */
export const glyph = styleVariants({
  bold: { ...vars.text.bodyLg, fontWeight: FONT_WEIGHT.bold },
  italic: { ...vars.text.bodyLg, fontStyle: 'italic' },
  underline: { ...vars.text.bodyLg, textDecoration: 'underline' },
});

/** Glyph of "Ajouter un hashtag" and "Mentionner un compte", 16 px and semibold in the mockup. */
export const mark = style({
  ...vars.text.title,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Line between the formatting and the insertions. Its 22 px take the closest step, 24 px. */
export const separator = style({
  width: BORDER_WIDTH,
  height: vars.space[6],
  marginInline: vars.space[2],
  background: vars.color.border,
});

/** Button that opens a panel, tinted while its panel is open. */
export const toggle = style({
  selectors: {
    '&[aria-expanded="true"]': {
      background: vars.color.accentTint,
      color: vars.color.onAccentTint,
    },
  },
});
