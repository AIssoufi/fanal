import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { PREVIEW_AVATAR_SIZE } from './constants';

/** Tabs of the networks, above the preview. */
export const tabs = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
});

/**
 * Tab of one network, a pill as in the Main mockup, but as tall as a touch target: the 44 px of
 * the accessibility rules win over its 36 px.
 */
export const tabRecipe = recipe({
  base: {
    ...vars.text.label,
    minWidth: vars.size.controlLg,
    minHeight: vars.size.controlLg,
    padding: `0 ${vars.space[4]}`,
    borderRadius: vars.radius.full,
    border: `${BORDER_WIDTH} solid ${vars.color.borderStrong}`,
    background: vars.color.surface,
    color: vars.color.ink,
    cursor: 'pointer',
  },
  variants: {
    active: {
      true: {
        borderColor: vars.color.ink,
        background: vars.color.ink,
        color: vars.color.surface,
      },
      false: {},
    },
  },
});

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

/** "Sélectionnez au moins un compte pour voir l’aperçu.", in a dashed frame. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  padding: `${vars.space[6]} ${vars.space[4]}`,
  borderRadius: vars.radius.lg,
  border: `${BORDER_WIDTH} dashed ${vars.color.borderStrong}`,
  textAlign: 'center',
  color: vars.color.inkMuted,
});
