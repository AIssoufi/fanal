/** Characters of the start of a text that names a post without a title, as its e-mail does. */
export const POST_START_LENGTH = 50;

/** Mark of a start of text cut between two words. */
export const POST_START_ELLIPSIS = '…';

/**
 * Blanks and punctuation dropped at the end of a cut start of text, before the ellipsis, as the
 * API drops them (`TRAILING_PUNCTUATION` of `emails/messages.py`).
 */
export const TRAILING_PUNCTUATION = /[ ,.;:!?]+$/u;
