import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';

import { FONT_WEIGHT } from '../../../../styles/constants';

/** The head: groups, name, description and links, 12 px apart. */
export const header = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** « Composants / Actions », above the name. */
export const breadcrumb = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/** The name and its pills. */
export const titleRow = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Name of the component. */
export const title = style({
  ...vars.text.displayXl,
  margin: 0,
});

/** Base of a pill next to the name. */
const pillBase = style({
  ...vars.text.caption,
  display: 'inline-flex',
  alignItems: 'center',
  height: vars.size.badgeSm,
  padding: `0 ${vars.space[3]}`,
  borderRadius: vars.radius.full,
  fontWeight: FONT_WEIGHT.semibold,
  whiteSpace: 'nowrap',
});

/** « Stable » on the accent tint, « axe : 0 violation » on the sunken surface. */
export const pill = styleVariants({
  status: [pillBase, { background: vars.color.accentTint, color: vars.color.onAccentTint }],
  axe: [pillBase, { background: vars.color.surfaceSunken, color: vars.color.inkSoft }],
});

/** What the component is for. */
export const description = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.inkSoft,
});

/** The links to the code, the mockup and the sheet. */
export const links = style({
  display: 'flex',
  flexWrap: 'wrap',
  columnGap: vars.space[4],
});
