import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../../styles/media';

/**
 * On a phone, the titles above the periods, 12 px apart (MobileStats mockup); from a tablet, the
 * titles on the left and the periods on the right, aligned on their bottom (Stats mockup).
 */
export const header = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  '@media': {
    [TABLET_MEDIA]: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: vars.space[4],
    },
  },
});

/**
 * The title, then the line about the data on a phone; the line above the title from a tablet.
 * The 2 px gap of the MobileStats mockup takes `space[1]`, the 6 px of the Stats one `space[2]`.
 */
export const titles = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  '@media': {
    [TABLET_MEDIA]: { flexDirection: 'column-reverse', gap: vars.space[2] },
  },
});

/** Title of the page, in `display-md` on a phone and `display-xl` from a tablet. */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
  color: vars.color.ink,
  '@media': {
    [TABLET_MEDIA]: vars.text.displayXl,
  },
});

/** "Données de démonstration", a caption on a phone and a label from a tablet. */
export const eyebrow = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
  '@media': {
    [TABLET_MEDIA]: { ...vars.text.label, fontWeight: FONT_WEIGHT.regular },
  },
});

/** " · 30 derniers jours", only from a tablet, as the mockups write it. */
export const periodName = style({
  display: 'none',
  '@media': {
    [TABLET_MEDIA]: { display: 'inline' },
  },
});

/**
 * Periods on the whole width in three equal columns on a phone, side by side from a tablet. The
 * doubled class wins over the rail of the segmented control.
 */
export const periods = style({
  selectors: {
    '&&': { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(0, 1fr)' },
  },
  '@media': {
    [TABLET_MEDIA]: {
      selectors: { '&&': { display: 'inline-flex' } },
    },
  },
});
