import { createThemeContract } from '@vanilla-extract/css';

import { themeValues } from '../generated/tokens';

/**
 * Theme contract of Fanal: one CSS variable per design token, grouped by category
 * (`color`, `shadow`, `font`, `text`, `space`, `radius`, `motion`, `size`).
 *
 * Styles read every color, size or font through it, never through a raw value, so a renamed or
 * missing token breaks the type-check. Its values come from the light or dark theme class set on
 * an ancestor element.
 *
 * @example style({ color: vars.color.ink, padding: vars.space[4] })
 */
export const vars = createThemeContract(themeValues.light);
