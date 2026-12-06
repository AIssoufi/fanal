import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Panel under the toolbar, on the surface, as in the Main mockup. */
export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** List of the accounts found, one under the other. */
export const accounts = style({
  display: 'flex',
  flexDirection: 'column',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/**
 * One account, a row of the whole width: its initials, then its name over its handle and its
 * network. The 48 px of the mockup take the touch target, 44 px; its 10 px gap, 12 px.
 */
export const account = style({
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  minHeight: vars.size.controlLg,
  padding: `${vars.space[1]} ${vars.space[2]}`,
  border: 0,
  borderRadius: vars.radius.sm,
  background: 'transparent',
  color: vars.color.ink,
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:hover': { background: vars.color.surfaceSunken },
  },
});

/** Name over the handle and the network. */
export const identity = style({
  display: 'flex',
  flexDirection: 'column',
});

/** Name of the account, in the 14 px semibold of the body. */
export const name = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
});

/** « @villedelyon · X », in the 12 px of the caption. */
export const meta = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** Message of an empty or unreadable list, in the 13 px of the label, regular. */
export const message = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/**
 * Failure to read the accounts, in the danger color, from the ScreenTexts mockup: the icon, the
 * message, then « Réessayer » after it. The 6 px between them take `space[2]`.
 */
export const loadFailure = style({
  ...vars.text.label,
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: vars.space[2],
  margin: 0,
  color: vars.color.danger,
});

/** Icon before the failure: its 14 px take 16 (`space[4]`). */
export const loadFailureIcon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
});

/** « Réessayer », a link in semibold of the danger color, 44 px high to be touched. */
export const retry = style({
  ...vars.text.label,
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: vars.size.controlLg,
  padding: 0,
  border: 'none',
  background: 'none',
  color: 'inherit',
  fontWeight: FONT_WEIGHT.semibold,
  textDecoration: 'underline',
  cursor: 'pointer',
});
