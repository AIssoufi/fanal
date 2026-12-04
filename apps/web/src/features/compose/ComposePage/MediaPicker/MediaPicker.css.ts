import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../../styles/media';
import { NARROW_LIBRARY_COLUMNS, WIDE_LIBRARY_COLUMNS } from './constants';

/** Content of the dialog: the library, then the descriptions of the images chosen. */
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** "Bibliothèque" and "Importer", on the left above the tab. */
export const tabs = style({
  alignSelf: 'flex-start',
});

/** "Images et vidéos déjà utilisées par l’équipe…", and the notices of the library. */
export const intro = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Media of the library, four a row from a tablet on (MediaPicker mockup), two on a phone. */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(${String(NARROW_LIBRARY_COLUMNS)}, minmax(0, 1fr))`,
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
  '@media': {
    [TABLET_MEDIA]: {
      gridTemplateColumns: `repeat(${String(WIDE_LIBRARY_COLUMNS)}, minmax(0, 1fr))`,
    },
  },
});

/** Library that could not be read: the message, then "Réessayer". */
export const notice = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Message of the library that could not be read. */
export const noticeText = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/** Fields of the descriptions of the images chosen, one under the other. */
export const altTexts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Description that the API did not save, in the danger color. */
export const error = style({
  ...vars.text.label,
  margin: 0,
  padding: `${vars.space[3]} ${vars.space[3]}`,
  borderRadius: vars.radius.sm,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});

/** "2 sur 4 choisis", on the left of the buttons. */
export const count = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  marginInlineEnd: 'auto',
  color: vars.color.inkMuted,
});
