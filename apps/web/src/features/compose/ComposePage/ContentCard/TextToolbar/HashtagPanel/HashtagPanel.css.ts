import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Panel under the toolbar, on the surface, as in the Main mockup. */
export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** « Hashtags déjà utilisés par l’équipe ». */
export const caption = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.inkMuted,
});

/** Row of the hashtags, which wraps. Its 6 px gap takes the closest step, 8 px. */
export const hashtags = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** Pill of one hashtag, 36 px high with 12 px of padding, in the 13 px semibold of the label. */
export const hashtag = style({
  ...vars.text.label,
  height: vars.size.controlSm,
  padding: `0 ${vars.space[3]}`,
  border: `${BORDER_WIDTH} solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.full,
  background: vars.color.surface,
  color: vars.color.ink,
  fontWeight: FONT_WEIGHT.semibold,
  cursor: 'pointer',
  selectors: {
    '&:hover': { background: vars.color.surfaceSunken },
  },
});

/** Number of uses after the hashtag, « · 24 ». */
export const uses = style({
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/** Message of an empty or unreadable list, in the 13 px of the label, regular. */
export const message = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});
