import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Head of the section: "Contenu" on the left, its hint on the right. */
export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: vars.space[3],
});

/** "Contenu", the label of the text area, drawn as a card title. */
export const label = style({
  ...vars.text.title,
});

/** "Un seul texte, adapté à chaque réseau". */
export const hint = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/** Frame of the editor around the text area. */
export const editor = style({
  border: `${BORDER_WIDTH} solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
  overflow: 'hidden',
});

/** Frame of the editor around a text that lacks something to go out, in the danger color. */
export const editorInvalid = style([editor, { borderColor: vars.color.danger }]);

/** Text of the post, in the `body-lg` style of the editor. */
export const textArea = style({
  ...vars.text.bodyLg,
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  border: 0,
  padding: vars.space[4],
  resize: 'vertical',
  background: vars.color.surface,
  color: vars.color.ink,
  fontFamily: 'inherit',
});

/** One counter per network of the post. */
export const counters = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
});
