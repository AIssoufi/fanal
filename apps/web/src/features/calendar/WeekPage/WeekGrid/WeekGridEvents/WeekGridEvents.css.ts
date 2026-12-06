import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, BORDER_WIDTH_STRONG } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { WEEK_EVENT_HEIGHT_PX } from '../constants';

/** Posts of a day. */
export const events = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** Place of a post, set by its time. */
export const eventItem = style({
  position: 'absolute',
  display: 'flex',
  height: `${String(WEEK_EVENT_HEIGHT_PX)}px`,
});

/** Button of a post, which details it. */
export const eventButton = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  padding: 0,
  border: 0,
  borderRadius: vars.radius.sm,
  background: 'none',
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
});

/** The event of the kit, as large as its place. */
export const event = style({
  flex: 1,
  minWidth: 0,
  boxSizing: 'border-box',
});

/**
 * The post detailed, outlined on the accent color; the 2 px of the mockup take the strong width.
 */
export const selectedEvent = style({
  outline: `${BORDER_WIDTH_STRONG} solid ${vars.color.accent}`,
  outlineOffset: `calc(-1 * ${BORDER_WIDTH})`,
});
