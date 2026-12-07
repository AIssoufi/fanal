/** Mark around the code of a text, as in Markdown: `aria-busy`. */
const CODE_MARK = '`';

/** A piece of a text: plain words, or code. */
export interface TextPiece {
  /** The words of the piece, without the marks of the code. */
  text: string;
  /** Whether the piece is code. */
  isCode: boolean;
}

/**
 * Splits a text into plain words and code, the code being between backticks as in Markdown. A
 * backtick left alone stays in the text.
 *
 * @param text The text, such as « Élément `button` natif ».
 * @returns The pieces, empty ones left out; an empty list for an empty text.
 * @example
 * splitInlineCode('Élément `button` natif');
 * // [{ text: 'Élément ', isCode: false }, { text: 'button', isCode: true },
 * //  { text: ' natif', isCode: false }]
 */
export function splitInlineCode(text: string): TextPiece[] {
  const parts = text.split(CODE_MARK);
  const hasLoneMark = parts.length % 2 === 0;
  // With an odd number of marks, the last one opens no code: it joins the text after it.
  const closedParts = hasLoneMark
    ? [...parts.slice(0, -2), `${parts.at(-2) ?? ''}${CODE_MARK}${parts.at(-1) ?? ''}`]
    : parts;

  return closedParts
    .map((part, index) => {
      const isCode = index % 2 === 1;
      return { text: part, isCode };
    })
    .filter(({ text: part }) => part !== '');
}
