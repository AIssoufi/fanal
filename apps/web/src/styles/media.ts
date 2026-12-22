import { MEDIA_EDGE_PX, TABLET_MIN_WIDTH_PX } from '@fanal/ui/styles';

/**
 * Narrowest tablet screen and media query of the phones, from the kit, whose controls grow on a
 * phone: one breakpoint for the kit and the app.
 */
export { PHONE_MEDIA, TABLET_MIN_WIDTH_PX } from '@fanal/ui/styles';

/** Narrowest desktop screen, in pixels: from it, the app shows the full sidebar. */
export const DESKTOP_MIN_WIDTH_PX = 1200;

/** Media query of tablet screens and wider, from the screen index of the mockups. */
export const TABLET_MEDIA = `screen and (min-width: ${String(TABLET_MIN_WIDTH_PX)}px)`;

/** Media query of desktop screens. */
export const DESKTOP_MEDIA = `screen and (min-width: ${String(DESKTOP_MIN_WIDTH_PX)}px)`;

/** Media query of the screens narrower than a desktop: phones and tablets. */
export const BELOW_DESKTOP_MEDIA = `screen and (max-width: ${String(DESKTOP_MIN_WIDTH_PX - MEDIA_EDGE_PX)}px)`;

/** Width under which a phone is narrow, in pixels, from the MobileLegal mockup. */
export const NARROW_PHONE_MAX_WIDTH_PX = 480;

/** Media query of the narrow phones, under 480 px, where the tables of terms stack their cells. */
export const NARROW_PHONE_MEDIA = `screen and (max-width: ${String(NARROW_PHONE_MAX_WIDTH_PX - MEDIA_EDGE_PX)}px)`;

/** Media query of the tablets only, from the width of a tablet to that of a desktop. */
export const TABLET_ONLY_MEDIA = `screen and (min-width: ${String(TABLET_MIN_WIDTH_PX)}px) and (max-width: ${String(DESKTOP_MIN_WIDTH_PX - MEDIA_EDGE_PX)}px)`;

/**
 * Media query of the devices whose main pointer is a finger: phones and tablets, whatever the width
 * of the window.
 */
export const TOUCH_MEDIA = '(pointer: coarse)';

/** Media query of a user who asks for less motion: animations stop. */
export const REDUCED_MOTION_MEDIA = '(prefers-reduced-motion: reduce)';
