import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

/**
 * Notice of the DemoRoles mockup: the padlock before the sentence, 16 px inside, corners of 12 px.
 * In a card, it takes the ground color; on the page, it is outlined as a card.
 */
export const notice = recipe({
  base: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: vars.space[3],
    padding: vars.space[4],
    borderRadius: vars.radius.lg,
    color: vars.color.inkSoft,
  },
  variants: {
    outlined: {
      true: {
        background: vars.color.surface,
        border: `${BORDER_WIDTH} solid ${vars.color.border}`,
      },
      false: { background: vars.color.ground },
    },
  },
});

/** Padlock, 18 px. */
export const icon = style({
  flex: 'none',
  width: vars.size.badgeXs,
  height: vars.size.badgeXs,
});

/** Sentence, 14 px. */
export const text = style({
  ...vars.text.body,
  margin: 0,
});
