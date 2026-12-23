import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../../styles/media';
import {
  ASIDE_COLUMN_BASIS,
  ASIDE_COLUMN_GROW,
  MAIN_COLUMN_BASIS,
  MAIN_COLUMN_GROW,
} from './constants';

/**
 * Column of the page. From a tablet, the room of the Profile mockup: 32 px on top, 40 px on the
 * sides, and 48 px at the bottom, which takes `space[10]`.
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[6],
  padding: `${vars.space[6]} ${vars.space[4]}`,
  '@media': {
    [TABLET_MEDIA]: { padding: `${vars.space[8]} ${vars.space[10]} ${vars.space[10]}` },
  },
});

/** "Modifications enregistrées", next to the button. */
export const status = style({
  ...vars.text.label,
  color: vars.color.accentStrong,
});

/** Main column and side column, which stack when they no longer fit side by side. */
export const columns = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.space[6],
});

/** Column of the "Informations" card. */
export const main = style({
  flex: `${String(MAIN_COLUMN_GROW)} 1 ${MAIN_COLUMN_BASIS}`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** Column of the "Mot de passe", "Session" and "Supprimer mon compte" cards. */
export const aside = style({
  flex: `${String(ASIDE_COLUMN_GROW)} 1 ${ASIDE_COLUMN_BASIS}`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});
