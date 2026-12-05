import { Link } from '@tanstack/react-router';

import { textLink } from '../../../styles/links.css';
import { LEGAL_TEXTS } from '../constants/texts';
import type { LegalDocument } from '../types';
import { LegalBlockView } from './LegalBlockView/LegalBlockView';
import { LegalContents } from './LegalContents/LegalContents';
import * as styles from './LegalPage.css';

/** Props of {@link LegalPage}. */
export interface LegalPageProps {
  /** Text of the page; nothing renders without one. */
  document?: LegalDocument;
}

/**
 * A legal page, from the LegalNotice, Privacy and MobileLegal mockups: the contents « Sur cette
 * page » beside a white article of 720 px on a tablet or a desktop, the article alone on a phone.
 * The article gives the date of the texts, the title, its lead, each section under a heading
 * with an anchor, then a foot with the link to the other legal page.
 */
export function LegalPage({ document }: LegalPageProps) {
  if (document === undefined) {
    return null;
  }

  return (
    <div className={styles.page}>
      <LegalContents sections={document.sections} />
      <article className={styles.article}>
        <p className={styles.updated}>{LEGAL_TEXTS.updatedOn}</p>
        <h1 className={styles.title}>{document.title}</h1>
        <p className={styles.lead}>{document.lead}</p>
        {document.sections.map((section) => (
          <section key={section.id} aria-labelledby={section.id} className={styles.section}>
            <h2 id={section.id} className={styles.heading}>
              {section.title}
            </h2>
            {section.blocks.map((block, index) => (
              // The blocks never move: their place is their key.
              <LegalBlockView key={String(index)} block={block} />
            ))}
          </section>
        ))}
        <footer className={styles.footer}>
          <span className={styles.footerItem}>{LEGAL_TEXTS.footer}</span>
          <Link to={document.otherPage.to} className={`${styles.footerItem} ${textLink}`}>
            {document.otherPage.label}
          </Link>
        </footer>
      </article>
    </div>
  );
}
