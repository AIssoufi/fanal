import { useId } from 'react';

import { LEGAL_TEXTS } from '../../constants/texts';
import type { LegalSection } from '../../types';
import * as styles from './LegalContents.css';

/** Props of {@link LegalContents}. */
export interface LegalContentsProps {
  /** Sections of the page, whose headings the contents link to. */
  sections?: readonly LegalSection[];
}

/**
 * Contents of a legal page, « Sur cette page », which stays in sight beside the article on a
 * tablet or a desktop, as the LegalNotice mockup; a phone shows the article alone, as MobileLegal.
 */
export function LegalContents({ sections = [] }: LegalContentsProps) {
  const titleId = useId();

  return (
    <nav aria-labelledby={titleId} className={styles.contents}>
      <span id={titleId} className={styles.title}>
        {LEGAL_TEXTS.contents}
      </span>
      <ul className={styles.list}>
        {sections.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`} className={styles.link}>
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
