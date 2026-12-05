import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../../styles/media';
import { LEGAL_CONTENTS_LETTER_SPACING, LEGAL_CONTENTS_WIDTH } from '../constants';

/** Contents, hidden on a phone; from a tablet, 220 px wide and kept 32 px under the top. */
export const contents = style({
  display: 'none',
  '@media': {
    [TABLET_MEDIA]: {
      position: 'sticky',
      top: vars.space[8],
      display: 'flex',
      flex: 'none',
      flexDirection: 'column',
      gap: vars.space[2],
      width: LEGAL_CONTENTS_WIDTH,
    },
  },
});

/** « SUR CETTE PAGE », 12 px in semibold capitals, in the muted ink. */
export const title = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  letterSpacing: LEGAL_CONTENTS_LETTER_SPACING,
  textTransform: 'uppercase',
  color: vars.color.inkMuted,
});

/** Links of the contents, without bullets. */
export const list = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A link, 14 px in the soft ink, a touch target of `control-lg`. */
export const link = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'center',
  minHeight: vars.size.controlLg,
  color: vars.color.inkSoft,
  textDecoration: 'none',
  selectors: {
    '&:hover': { color: vars.color.ink, textDecoration: 'underline' },
  },
});
