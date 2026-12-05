/** What sets the signature of an account apart from the text of a post: a blank line. */
export const SIGNATURE_SEPARATOR = '\n\n';

/**
 * Spaces and line breaks at the end of a text, which it loses before its signature, as the API
 * does (`domain/social_accounts.py`, `sign`), so that both count the same characters.
 */
export const TRAILING_BLANKS_PATTERN = /[ \t\r\n]+$/u;
