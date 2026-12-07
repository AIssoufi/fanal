import type { ReactNode } from 'react';

import * as styles from './DocSection.css';

/** Room between the title of a {@link DocSection} and its content. */
export type DocSectionSpacing = keyof typeof styles.section;

/** Props of {@link DocSection}. */
export interface DocSectionProps {
  /** Title of the section, such as « Commencer » or « Variantes ». */
  title?: string;
  /** Sentence under the title; left out without it. */
  lede?: string;
  /**
   * Room between the head and the content: `regular` (16 px) on the Accueil page, `tight`
   * (12 px) on the page of a component. An unknown value takes the regular room.
   *
   * @default 'regular'
   */
  spacing?: DocSectionSpacing;
  /** Content of the section, such as cards. */
  children?: ReactNode;
}

/**
 * Section of a documentation page: a title, a sentence, then its content, as the sections of
 * the Accueil page (SbWelcome mockup) and of the page of a component (SbButtonDocs mockup).
 */
export function DocSection({
  title = '',
  lede = '',
  spacing = 'regular',
  children,
}: DocSectionProps) {
  const sectionClass = Object.hasOwn(styles.section, spacing)
    ? styles.section[spacing]
    : styles.section.regular;
  return (
    <section className={sectionClass}>
      <div>
        {title !== '' && <h2 className={styles.title}>{title}</h2>}
        {lede !== '' && <p className={styles.lede}>{lede}</p>}
      </div>
      {children}
    </section>
  );
}
