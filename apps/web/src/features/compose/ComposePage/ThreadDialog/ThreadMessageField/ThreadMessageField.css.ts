import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** One message: its number, then its field. */
export const message = style({
  display: 'flex',
  gap: vars.space[4],
});

/** Label, actions, text area and gauge of the message, with room under it for the line. */
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  flex: 1,
  minWidth: 0,
  paddingBottom: vars.space[4],
});

/** Label on the left, buttons on the right, which wrap under it on a narrow screen. */
export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[2],
});

/** "Message principal", "Réponse 1"… */
export const label = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.inkSoft,
});

/** "Monter", "Descendre" and "Retirer", kept on one row: they wrap under the label together. */
export const actions = style({
  display: 'flex',
  gap: vars.space[1],
});

/** Each button of the row, as narrow as the "Retirer" of the mockup: its 10 px take 12 px. */
export const action = style({
  paddingInline: vars.space[3],
});

/** Text of the message. */
export const textArea = style({
  ...vars.text.body,
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  padding: `${vars.space[3]} ${vars.space[4]}`,
  border: `${BORDER_WIDTH} solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.md,
  resize: 'vertical',
  background: vars.color.surface,
  color: vars.color.ink,
  fontFamily: 'inherit',
});

/**
 * Text of a message too long for X, framed as a field in error, in `danger-strong` ("Règles de
 * conception": `danger` is for texts only).
 */
export const textAreaInvalid = style([textArea, { borderColor: vars.color.dangerStrong }]);
