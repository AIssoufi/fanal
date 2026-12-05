import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The way back, the title and the line under it, 10 px apart, which takes `space[3]`. */
export const header = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** « Tableau de bord », a link of 44 px with its arrow, as in the Review mockup. */
export const back = style({
  ...vars.text.label,
  alignSelf: 'flex-start',
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  minHeight: vars.size.controlLg,
  color: vars.color.accent,
  textDecoration: 'none',
  ':hover': { color: vars.color.accentStrong },
});

/** The title and the status, side by side. */
export const titleRow = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Name of the post, in the `display-xl` style. */
export const title = style({
  ...vars.text.displayXl,
  margin: 0,
  color: vars.color.ink,
});

/** « Soumise par … · prévue le … », in the muted color. */
export const line = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});
