import { splitInlineCode } from '../utils/inlineCode';
import * as styles from './CodeText.css';

/** Props of {@link CodeText}. */
export interface CodeTextProps {
  /** Text whose code is between backticks, such as « Élément `button` natif ». */
  text?: string;
}

/**
 * Text of the page of a component whose code, written between backticks, shows in the monospace
 * font, as `aria-busy` in the « Accessibilité » section. Renders nothing without text.
 */
export function CodeText({ text = '' }: CodeTextProps) {
  return (
    <>
      {splitInlineCode(text).map((piece, index) =>
        piece.isCode ? (
          // The pieces never move: their index is a stable key.
          <code key={index} className={styles.code}>
            {piece.text}
          </code>
        ) : (
          <span key={index}>{piece.text}</span>
        ),
      )}
    </>
  );
}
