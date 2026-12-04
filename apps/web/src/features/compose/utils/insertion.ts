import { WHITESPACE } from '../constants/insertion';

/** Parameters of {@link insertToken}. */
export interface InsertTokenParams {
  /** Text of the post. */
  text: string;
  /** What to insert, such as an emoji or a link. Blank, it changes nothing. */
  token: string;
  /** Start of the selection of the text area; the end of the text when missing or out of it. */
  selectionStart?: number;
  /** End of the selection, which the token replaces; the start of the selection by default. */
  selectionEnd?: number;
}

/** Text once a token is inserted, and where the cursor goes. */
export interface InsertedText {
  /** New text of the post. */
  text: string;
  /** Position of the cursor, right after the token. */
  cursor: number;
}

/**
 * Clamps a position of the selection to the text.
 *
 * @param params The position, possibly missing or out of the text, and the length of the text.
 * @returns A whole position from 0 to the length; the length when the position is missing.
 */
function clampPosition({ position, length }: { position: number | undefined; length: number }) {
  if (position === undefined || !Number.isFinite(position)) {
    return length;
  }
  return Math.min(Math.max(Math.trunc(position), 0), length);
}

/**
 * Inserts a token, such as an emoji or a link, at the cursor of the text, in place of the
 * selected text. A space separates it from a word that touches it on either side, so a link
 * never sticks to the text around it.
 *
 * @param params The text, the token and the selection.
 * @returns The new text, and the position of the cursor after the token.
 * @example insertToken({ text: 'Voir', token: 'https://maisonlumen.fr' })
 * // { text: 'Voir https://maisonlumen.fr', cursor: 27 }
 */
export function insertToken({
  text,
  token,
  selectionStart,
  selectionEnd,
}: InsertTokenParams): InsertedText {
  const start = clampPosition({ position: selectionStart, length: text.length });
  const end = Math.max(
    start,
    clampPosition({ position: selectionEnd ?? start, length: text.length }),
  );
  const trimmedToken = token.trim();
  if (trimmedToken === '') {
    return { text, cursor: start };
  }
  const before = text.slice(0, start);
  const after = text.slice(end);
  const needsSpaceBefore = before !== '' && !WHITESPACE.test(before.slice(-1));
  const needsSpaceAfter = after !== '' && !WHITESPACE.test(after.charAt(0));
  const inserted = `${needsSpaceBefore ? ' ' : ''}${trimmedToken}${needsSpaceAfter ? ' ' : ''}`;
  return {
    text: `${before}${inserted}${after}`,
    cursor: before.length + inserted.length,
  };
}
