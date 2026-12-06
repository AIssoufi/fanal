import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Widest line of the text under the title, 420 px as in the mockup. */
const DESCRIPTION_MAX_WIDTH = '420px';

/** Column of the step, centered, 14 px apart, which takes 12 px, with 28 px above and below. */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[3],
  padding: `${vars.space[6]} 0`,
  textAlign: 'center',
});

/**
 * Round mark of the tick, in the accent tint. Its 64 px take the closest size token, 44 px, as
 * the mark of « C’est envoyé ».
 */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.accentTint,
  color: vars.color.accent,
});

/**
 * « Compte LinkedIn connecté », 18 px semibold, which takes the `title` style. It takes the focus
 * without the ring of a control, since it cannot be activated.
 */
export const title = style({
  ...vars.text.title,
  margin: 0,
  overflowWrap: 'anywhere',
  selectors: {
    '&:focus': { outline: 'none' },
  },
});

/** « Il apparaît maintenant… », 14 px in the soft ink. */
export const description = style({
  ...vars.text.body,
  maxWidth: DESCRIPTION_MAX_WIDTH,
  margin: 0,
  color: vars.color.inkSoft,
});
