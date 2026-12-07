import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** A section of the Accueil page: its title and lede, then its cards. */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Title of the section. */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
});

/** Sentence under the title. */
export const lede = style({
  ...vars.text.body,
  margin: `${vars.space[1]} 0 0`,
  color: vars.color.inkMuted,
});
