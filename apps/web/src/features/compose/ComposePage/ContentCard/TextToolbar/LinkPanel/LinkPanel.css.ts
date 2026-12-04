import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { LINK_FIELD_BASIS } from './constants';

/** Panel under the toolbar: the field, then the buttons, which wrap under it on a narrow screen. */
export const panel = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  gap: vars.space[3],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** "Adresse du lien", which takes the room left. */
export const field = style({
  flex: `1 1 ${LINK_FIELD_BASIS}`,
});

/** "Sur X, chaque lien compte pour 23 caractères quelle que soit sa longueur.", on its own line. */
export const note = style({
  ...vars.text.caption,
  flexBasis: '100%',
  margin: 0,
  color: vars.color.inkMuted,
});
