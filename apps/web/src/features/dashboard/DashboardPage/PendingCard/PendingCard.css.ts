import { vars } from '@fanal/tokens';
import { BORDER_WIDTH_STRONG } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Posts to review, 12 px apart as in the mockup. */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** « Tout est validé. Rien en attente. », in a dashed frame; its 20 px by 12 px of room. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  padding: `${vars.space[5]} ${vars.space[3]}`,
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
  color: vars.color.inkMuted,
  textAlign: 'center',
});
