import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { LEGAL_BAR_HEIGHT, LEGAL_PHONE_BAR_HEIGHT } from './constants';

/** Whole page: white on a phone, as MobileLegal, the ground from a tablet. */
export const layout = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.surface,
  color: vars.color.ink,
  '@media': {
    [TABLET_MEDIA]: { background: vars.color.ground },
  },
});

/** White top bar, 64 px high and 16 px inside on a phone, 72 px and 40 px from a tablet. */
export const bar = style({
  boxSizing: 'border-box',
  display: 'flex',
  flex: 'none',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: LEGAL_PHONE_BAR_HEIGHT,
  paddingInline: vars.space[4],
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
  '@media': {
    [TABLET_MEDIA]: { height: LEGAL_BAR_HEIGHT, paddingInline: vars.space[10] },
  },
});

/** Logo and the word Fanal; the 10 px between them take `space[3]`, the 20 px phone word 22. */
export const brand = style({
  ...vars.text.wordmark,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  minHeight: vars.size.controlLg,
  color: vars.color.ink,
  textDecoration: 'none',
});

/**
 * « Se connecter » or « Retour à l’application », a link drawn as a button, without the underline
 * of links.
 */
export const barButton = style({
  textDecoration: 'none',
});

/** Main landmark, which the page fills. */
export const main = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
});
