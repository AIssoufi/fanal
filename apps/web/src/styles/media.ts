/** Narrowest tablet screen, in pixels: below it, the app uses its mobile layout. */
export const TABLET_MIN_WIDTH_PX = 768;

/** Narrowest desktop screen, in pixels: from it, the app shows the full sidebar. */
export const DESKTOP_MIN_WIDTH_PX = 1200;

/** Media query of tablet screens and wider, from the screen index of the mockups. */
export const TABLET_MEDIA = `screen and (min-width: ${String(TABLET_MIN_WIDTH_PX)}px)`;

/** Media query of desktop screens. */
export const DESKTOP_MEDIA = `screen and (min-width: ${String(DESKTOP_MIN_WIDTH_PX)}px)`;

/** Media query of a user who asks for less motion: animations stop. */
export const REDUCED_MOTION_MEDIA = '(prefers-reduced-motion: reduce)';
