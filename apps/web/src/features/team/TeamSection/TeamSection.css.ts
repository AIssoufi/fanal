import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Title and its line on the left, "Inviter un membre" on the right; they wrap when narrow. */
export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Title above its line, 4 px apart. */
export const heading = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

/** "Équipe", in the `title` style of the cards. */
export const title = style({
  ...vars.text.title,
  margin: 0,
});

/** "Qui peut écrire, programmer et valider", 13 px as in the mockup. */
export const description = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** List of the members, without its bullets. */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});
