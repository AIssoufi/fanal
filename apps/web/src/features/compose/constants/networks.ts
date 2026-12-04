/** Characters that X counts for any link, whatever its length (Main mockup, link popover). */
export const X_LINK_LENGTH = 23;

/**
 * Link that X shortens: `http://` or `https://`, whatever the case, up to the next blank, as the
 * API counts it (`domain/networks.py`). A bare address such as `maisonlumen.fr` counts in full.
 */
export const LINK_PATTERN = /https?:\/\/\S+/giu;
