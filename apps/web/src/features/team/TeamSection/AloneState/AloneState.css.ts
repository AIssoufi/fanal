import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { ALONE_TEXT_MAX_WIDTH } from './constants';

/**
 * The empty state, centred under a line in `surfaceSunken`, 8 px between its parts. The 20 px
 * above it take `space[5]`, the 4 px under it `space[1]`.
 */
export const alone = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[2],
  paddingBlock: `${vars.space[5]} ${vars.space[1]}`,
  paddingInline: vars.space[4],
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
  textAlign: 'center',
});

/** Round mark of two people, `surface-sunken` behind the soft ink; its 48 px take 44 px. */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.surfaceSunken,
  color: vars.color.inkSoft,
});

/** The two people, 22 px, on the space scale. */
export const icon = style({
  width: vars.space[6],
  height: vars.space[6],
});

/** « Vous êtes seul dans l’équipe », 16 px semibold. */
export const title = style({
  ...vars.text.title,
  margin: 0,
  fontWeight: FONT_WEIGHT.semibold,
});

/** The sentence, 360 px wide at most. */
export const description = style({
  ...vars.text.body,
  maxWidth: ALONE_TEXT_MAX_WIDTH,
  margin: 0,
  color: vars.color.inkSoft,
});
