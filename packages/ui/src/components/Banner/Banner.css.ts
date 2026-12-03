import { vars } from '@fanal/tokens';
import { createVar, style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../styles/constants';
import type { BannerTone } from './types';

/** Color of the icon, set by the tone. */
const iconColor = createVar();

/**
 * Frame of a banner, by `tone`, from the network banners of the SystemFeedback mockup. The
 * `notice` banner keeps the navigation colors, dark in both themes.
 */
export const bannerRecipe = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    paddingBlock: vars.space[3],
    paddingInline: vars.space[4],
    borderRadius: vars.radius.lg,
  },
  variants: {
    tone: {
      notice: {
        vars: { [iconColor]: vars.color.signal },
        background: vars.color.nav,
        color: vars.color.onNav,
      },
      success: {
        vars: { [iconColor]: 'currentColor' },
        background: vars.color.accentTint,
        color: vars.color.onAccentTint,
      },
    } satisfies Record<BannerTone, object>,
  },
});

/** Icon before the message, 20 px, in the tone color. */
export const icon = style({
  flex: 'none',
  width: vars.space[5],
  height: vars.space[5],
  color: iconColor,
});

/** Message of the banner. */
export const message = style({
  ...vars.text.body,
  flex: 1,
});

/**
 * Action of the banner, such as "Réessayer", outlined on the dark background. It is
 * `control-lg` high, the minimum touch target, where the mockup draws 36 px; its outline
 * (#454B52) takes `nav-active`, the nearest color of the navigation.
 */
export const action = style({
  ...vars.text.label,
  flex: 'none',
  height: vars.size.controlLg,
  paddingBlock: 0,
  paddingInline: vars.space[3],
  border: `${BORDER_WIDTH} solid ${vars.color.navActive}`,
  borderRadius: vars.radius.sm,
  background: 'transparent',
  color: 'inherit',
  fontWeight: FONT_WEIGHT.semibold,
  cursor: 'pointer',
});
