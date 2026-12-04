import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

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
