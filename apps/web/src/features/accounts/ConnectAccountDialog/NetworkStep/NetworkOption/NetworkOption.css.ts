import { vars } from '@fanal/tokens';
import {
  BORDER_WIDTH_STRONG,
  FOCUS_RING_OFFSET,
  FOCUS_RING_WIDTH,
  FONT_WEIGHT,
} from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Height of an option, 64 px as in the mockup: no size token is that tall. */
const OPTION_MIN_HEIGHT = '64px';

/**
 * Button of a network: its badge, then its name above its kind of account, 12 px apart, with a
 * 12 px radius. Pressed, it takes the accent border on the muted surface.
 */
export const option = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  width: '100%',
  minHeight: OPTION_MIN_HEIGHT,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius.lg,
  border: `${BORDER_WIDTH_STRONG} solid ${vars.color.border}`,
  background: vars.color.surface,
  color: vars.color.ink,
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:hover': { borderColor: vars.color.borderStrong },
    '&[aria-pressed="true"]': {
      borderColor: vars.color.accent,
      background: vars.color.surfaceMuted,
    },
    '&:focus-visible': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: FOCUS_RING_OFFSET,
    },
  },
});

/** Name above the kind, 2 px apart, which takes the smallest space, 4 px. */
export const text = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** Name of the network, 15 px semibold. */
export const name = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Kind of account, such as « Page entreprise ou profil », 12 px muted. */
export const kind = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});
