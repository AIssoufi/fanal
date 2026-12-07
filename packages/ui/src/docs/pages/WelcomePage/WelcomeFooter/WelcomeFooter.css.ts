import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH } from '../../../../styles/constants';

/** The version on the left, the links on the right, under a rule. */
export const footer = style({
  ...vars.text.caption,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[4],
  paddingTop: vars.space[5],
  borderTop: `${BORDER_WIDTH} solid ${vars.color.border}`,
  color: vars.color.inkMuted,
});

/** The links. */
export const links = style({
  display: 'flex',
  gap: vars.space[5],
});
