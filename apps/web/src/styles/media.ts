/** Narrowest tablet screen, in pixels: below it, the app uses its mobile layout. */
export const TABLET_MIN_WIDTH_PX = 768;

/** Narrowest desktop screen, in pixels: from it, the app shows the full sidebar. */
export const DESKTOP_MIN_WIDTH_PX = 1200;

/** Media query of tablet screens and wider, from the screen index of the mockups. */
export const TABLET_MEDIA = `screen and (min-width: ${String(TABLET_MIN_WIDTH_PX)}px)`;

/** Media query of desktop screens. */
export const DESKTOP_MEDIA = `screen and (min-width: ${String(DESKTOP_MIN_WIDTH_PX)}px)`;

/**
 * Gap below a width at which a media query of maximum width stops, so that it never overlaps the
 * query of minimum width that starts there, even at a fractional zoom.
 */
const MEDIA_EDGE_PX = 0.02;

/** Media query of phone screens, narrower than a tablet. */
export const PHONE_MEDIA = `screen and (max-width: ${String(TABLET_MIN_WIDTH_PX - MEDIA_EDGE_PX)}px)`;

/** Media query of the screens narrower than a desktop: phones and tablets. */
export const BELOW_DESKTOP_MEDIA = `screen and (max-width: ${String(DESKTOP_MIN_WIDTH_PX - MEDIA_EDGE_PX)}px)`;

/** Width under which a phone is narrow, in pixels, from the MobileLegal mockup. */
export const NARROW_PHONE_MAX_WIDTH_PX = 480;

/** Media query of the narrow phones, under 480 px, where the tables of terms stack their cells. */
export const NARROW_PHONE_MEDIA = `screen and (max-width: ${String(NARROW_PHONE_MAX_WIDTH_PX - MEDIA_EDGE_PX)}px)`;

/** Media query of the tablets only, from the width of a tablet to that of a desktop. */
export const TABLET_ONLY_MEDIA = `screen and (min-width: ${String(TABLET_MIN_WIDTH_PX)}px) and (max-width: ${String(DESKTOP_MIN_WIDTH_PX - MEDIA_EDGE_PX)}px)`;

/** Media query of a user who asks for less motion: animations stop. */
export const REDUCED_MOTION_MEDIA = '(prefers-reduced-motion: reduce)';
