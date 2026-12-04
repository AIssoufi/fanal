import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Column of the fields of a dialog story. */
export const fields = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/**
 * Round mark above the title of the alert story, from the SessionExpired mockup. Its 48 px take
 * the closest size token, 44 px; its #FDF3DF and #6B4A00 have no token, so it takes `ground` and
 * `warning`, as the web app does.
 */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.ground,
  color: vars.color.warning,
});
