import { themeValues, vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../../styles/constants';
import { EYEBROW_LETTER_SPACING } from '../../../components/DocPage/constants';
import { PREVIEW_WIDTH_PX } from './constants';

/** The dark banner: the presentation on the left, real components on the right. */
export const hero = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[10],
  padding: vars.space[10],
  borderRadius: vars.radius['2xl'],
  background: vars.color.nav,
  color: vars.color.onNav,
});

/** Small capitals, title, sentence, pills and links. */
export const intro = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** « Design system », in small capitals of the signal. */
export const eyebrow = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  letterSpacing: EYEBROW_LETTER_SPACING,
  textTransform: 'uppercase',
  color: vars.color.signal,
});

/** « Fanal UI ». */
export const title = style({
  ...vars.text.displayXl,
  margin: 0,
});

/** What the kit is. */
export const description = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.onNavMuted,
});

/** The four pills. */
export const pills = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A pill: version, number of components, themes, axe. */
export const pill = style({
  ...vars.text.caption,
  display: 'inline-flex',
  alignItems: 'center',
  height: vars.size.badgeSm,
  padding: `0 ${vars.space[3]}`,
  borderRadius: vars.radius.full,
  fontWeight: FONT_WEIGHT.semibold,
  background: vars.color.navActive,
});

/** The two links. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[3],
});

/** Arrow of « Parcourir les composants ». */
export const arrow = style({
  width: vars.space[4],
  height: vars.space[4],
});

/**
 * « Ouvrir l’application »: an outlined button on the dark banner, its outline in the strong
 * border of the dark theme, as the mockup draws it.
 */
export const openApp = style({
  ...vars.text.body,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: vars.size.controlLg,
  padding: `0 ${vars.space[5]}`,
  borderRadius: vars.radius.md,
  border: `${BORDER_WIDTH} solid ${themeValues.dark.color.borderStrong}`,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.onNav,
  textDecoration: 'none',
  selectors: {
    '&:hover': { background: vars.color.navRaised },
  },
});

/** The white card of real components. */
export const preview = style({
  display: 'flex',
  flexDirection: 'column',
  flexShrink: 0,
  gap: vars.space[3],
  width: PREVIEW_WIDTH_PX,
  padding: vars.space[5],
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
  color: vars.color.ink,
});

/** A row of the card: the pills, or the buttons. */
export const previewRow = style({
  display: 'flex',
  gap: vars.space[2],
});
