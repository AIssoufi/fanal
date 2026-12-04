import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { NETWORK_COLUMN_WIDTHS } from './constants';

/**
 * Full preview over the whole window, as the FullPreview mockup draws it as a page. Its #E9EBE7
 * ground has no token: it takes the closest, `surfaceSunken`.
 */
export const dialog = style({
  position: 'fixed',
  inset: 0,
  width: '100%',
  height: '100%',
  maxWidth: 'none',
  maxHeight: 'none',
  margin: 0,
  padding: 0,
  border: 'none',
  overflowY: 'auto',
  background: vars.color.surfaceSunken,
  color: vars.color.ink,
  selectors: {
    '&[open]': {
      display: 'flex',
      flexDirection: 'column',
    },
  },
});

/** Bar of the preview: the way back and the title on the left, the device and the action on the right. */
export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: `${vars.space[3]} ${vars.space[5]}`,
  padding: `${vars.space[4]} ${vars.space[8]}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** "Retour à l’édition", then the title and its line. */
export const start = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Title above the planned date and the accounts. */
export const titles = style({
  display: 'flex',
  flexDirection: 'column',
});

/** "Aperçu". Its 20 px take the closest title size, 24 px. */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
});

/** "Jeudi 10 décembre à 09 h 30 · 3 comptes". */
export const subtitle = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** Choice of the device, then the primary action. */
export const end = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Columns of the networks, centered, which wrap on a narrow window. */
export const networks = style({
  flex: 1,
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  alignItems: 'flex-start',
  gap: vars.space[6],
  padding: vars.space[8],
});

/** "Sélectionnez au moins un compte pour voir l’aperçu.", in a dashed frame. */
export const empty = style({
  ...vars.text.body,
  flex: `0 1 ${NETWORK_COLUMN_WIDTHS.desktop}`,
  margin: 0,
  padding: `${vars.space[6]} ${vars.space[4]}`,
  borderRadius: vars.radius.lg,
  border: `${BORDER_WIDTH} dashed ${vars.color.borderStrong}`,
  background: vars.color.surface,
  textAlign: 'center',
  color: vars.color.inkMuted,
});
