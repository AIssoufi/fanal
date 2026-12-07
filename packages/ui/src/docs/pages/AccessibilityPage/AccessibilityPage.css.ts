import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The section on how to check the kit: its title, then its steps. */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** Title of the section. */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
});
