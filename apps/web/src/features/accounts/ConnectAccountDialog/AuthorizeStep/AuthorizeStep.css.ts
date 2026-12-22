import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';

/** Size of the marks of the permissions, 18 px as in the mockup, the smallest badge size. */
const MARK_SIZE = vars.size.badgeXs;

/** The notice above the permissions, 16 px apart. */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Badge and sentence on the ground color, 14 px apart, which takes 12 px, 12 px of radius. */
export const notice = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  background: vars.color.ground,
});

/** « La connexion à … est simulée… », 14 px. */
export const noticeText = style({
  ...vars.text.body,
  margin: 0,
});

/** The two lists, 8 px apart. */
export const permissions = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** « Fanal pourra », 13 px semibold in the soft ink. */
export const heading = style({
  ...vars.text.label,
  margin: 0,
  color: vars.color.inkSoft,
});

/** « Fanal ne pourra pas », 8 px further below the first list. */
export const headingAfter = style([heading, { marginTop: vars.space[2] }]);

/** A list of permissions, 8 px apart, without bullets. */
export const list = style({
  ...vars.text.body,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A permission, its mark 10 px before, which takes 12 px. */
export const item = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[3],
});

/** Mark of a permission, 2 px lower to meet the first line, which takes 4 px. */
const markBase = style({
  flex: 'none',
  width: MARK_SIZE,
  height: MARK_SIZE,
  marginTop: vars.space[1],
});

/** The tick of what Fanal may do, in the accent; the cross of what it may not, muted. */
export const mark = styleVariants({
  granted: [markBase, { color: vars.color.accent }],
  refused: [markBase, { color: vars.color.inkMuted }],
});
