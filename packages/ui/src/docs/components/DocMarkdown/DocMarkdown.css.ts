import { vars } from '@fanal/tokens';
import { globalStyle, style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../constants';

/** Text of a section of a README, in the body style of the kit. */
export const prose = style({
  ...vars.text.body,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  color: vars.color.inkSoft,
});

globalStyle(`${prose} > *`, { margin: 0 });

globalStyle(`${prose} h2`, {
  ...vars.text.displayMd,
  marginTop: vars.space[5],
  color: vars.color.ink,
});

globalStyle(`${prose} h3`, {
  ...vars.text.title,
  marginTop: vars.space[3],
  color: vars.color.ink,
});

globalStyle(`${prose} ul, ${prose} ol`, {
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  paddingLeft: vars.space[5],
});

globalStyle(`${prose} strong`, { fontWeight: FONT_WEIGHT.semibold, color: vars.color.ink });

globalStyle(`${prose} a`, { color: vars.color.accent });

globalStyle(`${prose} code`, {
  ...vars.text.caption,
  fontFamily: CODE_FONT_FAMILY,
  padding: `0 ${vars.space[1]}`,
  borderRadius: vars.radius.xs,
  background: vars.color.surfaceSunken,
  color: vars.color.ink,
});

globalStyle(`${prose} table`, { borderCollapse: 'collapse', width: '100%' });

globalStyle(`${prose} th, ${prose} td`, {
  padding: `${vars.space[2]} ${vars.space[3]} ${vars.space[2]} 0`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  textAlign: 'left',
  verticalAlign: 'top',
});

globalStyle(`${prose} th`, {
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.inkMuted,
});
