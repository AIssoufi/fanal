import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';
import { FORM_MAX_WIDTH } from './constants';

/**
 * Sign-in page of the Login mockup: the dark brand panel and the form side by side on a white
 * page. Phones show the form alone, under a small brand, as MobileLogin does.
 */
export const page = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  minHeight: '100dvh',
  background: vars.color.surface,
  color: vars.color.ink,
  '@media': {
    [TABLET_MEDIA]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
  },
});

/**
 * Half of the page that holds the form: from the top on phones (48 and 24 px in MobileLogin, 48
 * taking `space[10]`), centered from tablets (48 and 32 px in Login, 48 taking `space[10]`).
 */
export const formSide = style({
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'center',
  paddingBlockStart: vars.space[10],
  paddingBlockEnd: vars.space[6],
  paddingInline: vars.space[6],
  '@media': {
    [TABLET_MEDIA]: {
      alignItems: 'center',
      paddingBlock: vars.space[10],
      paddingInline: vars.space[8],
    },
  },
});

/** Lantern and word Fanal above the title on phones, where the brand panel is hidden. */
export const phoneBrand = style({
  ...vars.text.wordmark,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  '@media': {
    [TABLET_MEDIA]: { display: 'none' },
  },
});

/**
 * Column of the heading, the form, the box of the demo and the link to the sign-up: 20 px apart
 * on phones, as in MobileLogin, so that the box fits on the screen; 24 px from tablets.
 */
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  width: '100%',
  maxWidth: FORM_MAX_WIDTH,
  '@media': {
    [TABLET_MEDIA]: { gap: vars.space[6] },
  },
});

/** Title and the welcome under it. */
export const heading = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** Title of the page: 28 px on phones as in MobileLogin, 32 px from tablets as in Login. */
export const title = style({
  ...vars.text.displayLg,
  margin: 0,
  '@media': {
    [TABLET_MEDIA]: vars.text.displayXl,
  },
});

/** Welcome under the title. */
export const subtitle = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Fields, box and button of the form, 16 px apart. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Link "Mot de passe oublié ?" of the label row, at the size of the label. */
export const forgotPassword = style({
  ...vars.text.label,
});

/** Button of the form, as wide as the column. */
export const submit = style({
  width: '100%',
});

/** "Pas encore de compte ?" and its link, centered under the form. */
export const switchAccount = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
  textAlign: 'center',
});
