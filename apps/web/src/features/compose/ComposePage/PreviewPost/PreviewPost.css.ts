import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT, lineClamp } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { PREVIEW_AVATAR_SIZE, PREVIEW_LINES_PROPERTY, PREVIEW_MEDIA_HEIGHTS } from './constants';
import type { PreviewMediaSize } from './types';

/** Post as a network could show it. */
export const post = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[4],
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
});

/** Avatar, name and handle of the account. */
export const author = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Initials of the account in a circle of the signal color. */
export const avatar = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.bold,
  flex: 'none',
  width: PREVIEW_AVATAR_SIZE,
  height: PREVIEW_AVATAR_SIZE,
  borderRadius: vars.radius.full,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: vars.color.signal,
  color: vars.color.ink,
});

/** Name above the handle. */
export const identity = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
});

/** Name of the account. */
export const name = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Handle and moment of the post. */
export const handle = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** Text of the post, with its line breaks. */
export const text = style({
  ...vars.text.bodyLg,
  margin: 0,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  overflow: 'hidden',
});

/**
 * The text cut with an ellipsis after the number of lines that the post sets in
 * `PREVIEW_LINES_PROPERTY`, as the FullPreview mockup cuts it.
 */
export const clampedText = style(lineClamp(`var(${PREVIEW_LINES_PROPERTY})`));

/** "… voir plus", after a text cut by its height (FullPreview mockup). */
export const more = style({
  ...vars.text.label,
  color: vars.color.inkMuted,
});

/** "Ce texte dépasse de 12 caractères la limite de X.", on the danger tint. */
export const overLimit = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  padding: `${vars.space[3]} ${vars.space[3]}`,
  borderRadius: vars.radius.sm,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});

/** First media of the post, at the height of where it shows. */
export const mediaRecipe = recipe({
  base: { borderRadius: vars.radius.md },
  variants: {
    size: {
      editor: { height: PREVIEW_MEDIA_HEIGHTS.editor },
      mobile: { height: PREVIEW_MEDIA_HEIGHTS.mobile },
      desktop: { height: PREVIEW_MEDIA_HEIGHTS.desktop },
    } satisfies Record<PreviewMediaSize, object>,
  },
});

/** "J’aime", "Commenter" and "Partager", under a line. */
export const actions = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  display: 'flex',
  justifyContent: 'space-between',
  gap: vars.space[2],
  paddingTop: vars.space[3],
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
  color: vars.color.inkMuted,
});
