import { Link } from '@tanstack/react-router';

import { textLink } from '../../../../styles/links.css';
import { LEGAL_TEXTS } from '../../constants/texts';
import type { LegalPart } from '../../types';
import * as styles from './LegalText.css';

/** Props of {@link LegalText}. */
export interface LegalTextProps {
  /** Parts of the text, in order; nothing renders without any. */
  parts?: readonly LegalPart[];
}

/**
 * A text of a legal page, made of parts: words, a highlighted mark of a text that Adam has to
 * write, the contact address as a mail link, or a link to the other legal page. An unknown part
 * renders nothing.
 */
export function LegalText({ parts = [] }: LegalTextProps) {
  return (
    <>
      {parts.map((part, index) => {
        // The parts never move: their place is their key.
        const key = String(index);
        if (typeof part === 'string') {
          return <span key={key}>{part}</span>;
        }
        switch (part.kind) {
          case 'placeholder':
            return (
              <mark key={key} className={styles.placeholder}>
                {part.text}
              </mark>
            );
          case 'mail':
            return (
              <a key={key} href={`mailto:${LEGAL_TEXTS.contactEmail}`} className={textLink}>
                {LEGAL_TEXTS.contactEmail}
              </a>
            );
          case 'link':
            return (
              <Link key={key} to={part.to} className={textLink}>
                {part.text}
              </Link>
            );
          default:
            return null;
        }
      })}
    </>
  );
}
