import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { BORDER_WIDTH } from '../../styles/constants';
import { BACKDROP_OPACITY, DIALOG_WIDTHS } from './constants';
import type { DialogIconPosition, DialogSize } from './types';

/** Room kept between a dialog and the edges of a small screen. */
const SCREEN_MARGIN = `calc(2 * ${vars.space[4]})`;

/**
 * Frame of a dialog, by `size`, from the mockups: `surface`, `radius-2xl` and `shadow-dialog`,
 * over a veil in the navigation color. The 28 px paddings of the mockups take 24 px.
 */
export const dialogRecipe = recipe({
  base: {
    width: DIALOG_WIDTHS.md,
    maxWidth: `calc(100% - ${SCREEN_MARGIN})`,
    maxHeight: `calc(100% - ${SCREEN_MARGIN})`,
    padding: 0,
    border: 0,
    borderRadius: vars.radius['2xl'],
    background: vars.color.surface,
    color: vars.color.ink,
    boxShadow: vars.shadow.dialog,
    selectors: {
      '&[open]': { display: 'flex', flexDirection: 'column' },
      '&::backdrop': {
        background: `color-mix(in srgb, ${vars.color.nav} ${BACKDROP_OPACITY}, transparent)`,
      },
    },
  },
  variants: {
    size: {
      sm: { width: DIALOG_WIDTHS.sm },
      md: {},
      lg: { width: DIALOG_WIDTHS.lg },
      xl: { width: DIALOG_WIDTHS.xl },
    } satisfies Record<DialogSize, object>,
  },
});

/** Head of a dialog: its title and description, and the close button on the right. */
export const head = style({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: vars.space[4],
  padding: `${vars.space[6]} ${vars.space[6]} ${vars.space[5]}`,
});

/**
 * Mark, title and description of the head, by `iconPosition`: a column, the mark above the
 * title, or a grid whose first column holds the mark beside the title and the description, as
 * the head of the AccountSettings mockup (14 and 2 px gaps, taken as 12 and 4 px).
 */
export const headTextRecipe = recipe({
  base: {
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[2],
  },
  variants: {
    iconPosition: {
      top: {},
      start: {
        display: 'grid',
        gridTemplateColumns: 'auto 1fr',
        alignItems: 'center',
        columnGap: vars.space[3],
        rowGap: vars.space[1],
      },
    } satisfies Record<DialogIconPosition, object>,
  },
});

/**
 * Mark of the head, at its own size rather than the width of the column; beside the title, it
 * spans the rows of the title and the description, centered.
 */
export const iconRecipe = recipe({
  base: {
    alignSelf: 'flex-start',
  },
  variants: {
    iconPosition: {
      top: {},
      start: { gridRow: 'span 2', alignSelf: 'center' },
    } satisfies Record<DialogIconPosition, object>,
  },
});

/**
 * Title of a dialog, in the `display-md` style. Focused by the script as the dialog opens, with
 * `focusTitle`, it shows no ring: it is not a control.
 */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
  selectors: {
    '&:focus': { outline: 'none' },
  },
});

/** Description under the title. */
export const description = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/** Content of a dialog, which scrolls when the dialog reaches the height of the screen. */
export const body = style({
  flex: 1,
  overflowY: 'auto',
  padding: `0 ${vars.space[6]} ${vars.space[5]}`,
});

/** Row of the actions, at the bottom, separated by a line. */
export const footer = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: vars.space[3],
  padding: `${vars.space[4]} ${vars.space[6]}`,
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});
