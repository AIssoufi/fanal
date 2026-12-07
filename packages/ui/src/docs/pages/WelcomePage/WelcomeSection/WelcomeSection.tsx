import type { ReactNode } from 'react';

import * as styles from './WelcomeSection.css';

/** Props of {@link WelcomeSection}. */
export interface WelcomeSectionProps {
  /** Title of the section, such as « Commencer ». */
  title?: string;
  /** Sentence under the title; left out without it. */
  lede?: string;
  /** Cards of the section. */
  children?: ReactNode;
}

/**
 * Section of the Accueil page under the banner (SbWelcome mockup): a title, a sentence, then its
 * cards. Shared by « Commencer », « Fondations », « Composants » and « Principes ».
 */
export function WelcomeSection({ title = '', lede = '', children }: WelcomeSectionProps) {
  return (
    <section className={styles.section}>
      <div>
        {title !== '' && <h2 className={styles.title}>{title}</h2>}
        {lede !== '' && <p className={styles.lede}>{lede}</p>}
      </div>
      {children}
    </section>
  );
}
