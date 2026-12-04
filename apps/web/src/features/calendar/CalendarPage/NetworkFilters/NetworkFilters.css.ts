import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { HIDDEN_BADGE_OPACITY } from './constants';

/** Row of the filters, which wraps on a narrow screen. */
export const filters = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[2],
});

/** « Réseaux », before the filters. */
export const label = style({
  ...vars.text.label,
  marginInlineEnd: vars.space[1],
  color: vars.color.inkSoft,
});

/**
 * Filter of a network, a pill with its badge and its name. The 36 px of the mockup grow to the
 * 44 px of a touch target.
 */
export const filter = style({
  ...vars.text.label,
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  minHeight: vars.size.controlLg,
  paddingBlock: 0,
  paddingInline: `${vars.space[2]} ${vars.space[3]}`,
  border: `${BORDER_WIDTH} solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.full,
  background: vars.color.surface,
  color: vars.color.ink,
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed="false"]': {
      borderColor: vars.color.surfaceSunken,
      background: vars.color.surfaceSunken,
      color: vars.color.inkMuted,
    },
  },
});

/** Badge of a hidden network, faded. */
export const hiddenBadge = style({
  opacity: HIDDEN_BADGE_OPACITY,
});
