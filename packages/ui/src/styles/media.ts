/**
 * Narrowest tablet screen, in pixels, from the screen index of the mockups: below it, the app uses
 * its phone layout, and the controls of the kit grow to `control-xl` ("Règles de conception" of
 * the design system).
 */
export const TABLET_MIN_WIDTH_PX = 768;

/**
 * Gap below a width at which a media query of maximum width stops, so that it never overlaps the
 * query of minimum width that starts there, even at a fractional zoom.
 */
export const MEDIA_EDGE_PX = 0.02;

/** Media query of phone screens, narrower than a tablet. */
export const PHONE_MEDIA = `screen and (max-width: ${String(TABLET_MIN_WIDTH_PX - MEDIA_EDGE_PX)}px)`;
