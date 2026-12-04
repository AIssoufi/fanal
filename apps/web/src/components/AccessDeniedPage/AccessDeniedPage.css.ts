import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../styles/media';
import { ACCESS_DENIED_CARD_MAX_WIDTH } from './constants';

/**
 * Room of the page, with the card in its middle as in the AccessDenied mockup. The 32 × 40 px
 * around it from a tablet take `space[8]` and `space[10]`; the 48 px at the bottom, `space[10]`.
 */
export const page = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  minHeight: '100%',
  padding: vars.space[4],
  '@media': {
    [TABLET_MEDIA]: {
      minHeight: '100dvh',
      paddingBlock: `${vars.space[8]} ${vars.space[10]}`,
      paddingInline: vars.space[10],
    },
  },
});

/** White card of the screen; its 18 px corners take `radius['2xl']`. */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: ACCESS_DENIED_CARD_MAX_WIDTH,
  padding: vars.space[8],
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius['2xl'],
  background: vars.color.surface,
});

/**
 * Round mark of the lock, on the sunken surface. Its 56 px take the closest size token, 44 px, as
 * the marks of the status steps.
 */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.surfaceSunken,
  color: vars.color.inkSoft,
});

/** Title; the 26 px of the mockup take `display-md`, 24 px. */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
  color: vars.color.ink,
});

/** Text under the title; the 15 px of the mockup take `body-lg`. */
export const description = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.inkSoft,
});

/** The two actions, side by side, which wrap on a narrow screen. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[3],
});

/** Place of the sent message, which takes the focus without the ring of a control. */
export const sent = style({
  selectors: {
    '&:focus': { outline: 'none' },
  },
});

/** Why the request failed, under the buttons. */
export const error = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.danger,
});
