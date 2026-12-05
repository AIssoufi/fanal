import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../../styles/media';

/** Banners, one per account to reconnect, 12 px apart. */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/**
 * An account to reconnect, in the danger tint: 13 px on a phone and 14 px from a tablet, its
 * 12 px by 14 or 16 px of room take `space[3]` and `space[4]`, its 10 px gap `space[3]`.
 */
export const banner = style({
  ...vars.text.label,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius.lg,
  background: vars.color.dangerTint,
  color: vars.color.danger,
  fontWeight: FONT_WEIGHT.regular,
  textDecoration: 'none',
  '@media': {
    [TABLET_MEDIA]: vars.text.body,
  },
});

/** Mark of the alert. */
export const icon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
});

/** The alert, which takes the room left. */
export const text = style({
  flex: 1,
  minWidth: 0,
});

/** « Reconnecter », in bold. */
export const action = style({
  flex: 'none',
  fontWeight: FONT_WEIGHT.semibold,
});
