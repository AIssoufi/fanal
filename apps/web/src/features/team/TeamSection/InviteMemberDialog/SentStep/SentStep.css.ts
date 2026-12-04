import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { SENT_DETAILS_MAX_WIDTH } from './constants';

/** Column of the step, centered, 12 px apart as in the mockup. */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[3],
  textAlign: 'center',
});

/**
 * Round mark of the envelope, in the accent tint. Its 64 px take the closest size token, 44 px, as
 * the mark of "Vérifiez votre boîte mail".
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
 * "Invitation envoyée à …", 16 px in the `title` style. It takes the focus without the ring of a
 * control, since it cannot be activated.
 */
export const title = style({
  ...vars.text.title,
  margin: 0,
  overflowWrap: 'anywhere',
  selectors: {
    '&:focus': { outline: 'none' },
  },
});

/** Role and validity of the link, 420 px wide at most as in the mockup. */
export const details = style({
  ...vars.text.body,
  maxWidth: SENT_DETAILS_MAX_WIDTH,
  margin: 0,
  color: vars.color.inkSoft,
});
