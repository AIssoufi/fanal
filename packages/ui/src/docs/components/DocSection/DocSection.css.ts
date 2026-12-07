import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';

/** Base of a section: its title and lede, then its content. */
const sectionBase = style({
  display: 'flex',
  flexDirection: 'column',
});

/**
 * A section, with 16 px under its head on the Accueil page (SbWelcome) and 12 px on the page of a
 * component (SbButtonDocs).
 */
export const section = styleVariants({
  regular: [sectionBase, { gap: vars.space[4] }],
  tight: [sectionBase, { gap: vars.space[3] }],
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
