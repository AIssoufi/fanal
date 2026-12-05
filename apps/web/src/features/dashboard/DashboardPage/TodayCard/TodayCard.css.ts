import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { DESKTOP_MEDIA, PHONE_MEDIA, TABLET_MEDIA } from '../../../../styles/media';
import { TIME_WIDTH } from './constants';

/**
 * The card; on a phone, a plain section whose title and posts are 10 px apart (`space[3]`),
 * without frame (MobileHome mockup).
 */
export const card = style({
  '@media': {
    [PHONE_MEDIA]: {
      selectors: {
        // Twice the class, to win over the style of the card whatever the order of the sheets.
        '&&': {
          gap: vars.space[3],
          padding: 0,
          border: 'none',
          background: 'none',
        },
      },
    },
  },
});

/**
 * Posts of the day, 10 px apart in the mockup, which takes `space[3]`; on a tablet, two by two
 * (TabletHome mockup).
 */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
  '@media': {
    [TABLET_MEDIA]: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    },
    [DESKTOP_MEDIA]: {
      display: 'flex',
    },
  },
});

/** A post on the light green of the accent; the 14 px of the mockup take `space[4]`. */
export const item = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius.lg,
  background: vars.color.accentTint,
});

/** Time of the post; the 18 px of the mockup take the `title` style, in the display family. */
export const time = style({
  ...vars.text.title,
  fontFamily: vars.text.displayMd.fontFamily,
  flex: 'none',
  width: TIME_WIDTH,
  color: vars.color.onAccentTint,
});

/** Title and line of the post; the 2 px between them take `space[1]`. */
export const texts = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** Title of the post. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** Networks and state of the post. */
export const meta = style({
  ...vars.text.caption,
  color: vars.color.onAccentTint,
});

/** "Modifier", which keeps its width. */
export const edit = style({
  flex: 'none',
});
