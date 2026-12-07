import { lightTheme } from '@fanal/tokens';
import type { ReactNode } from 'react';

import { joinClassNames } from '../../../utils/classNames';
import { isEmptyNode } from '../../../utils/nodes';
import { STORYBOOK_UNSTYLED_CLASS } from './constants';
import * as styles from './DocPage.css';

/** Props of {@link DocPage}. */
export interface DocPageProps {
  /** Small capitals above the title, such as « Fondations ». */
  eyebrow?: string;
  /** Title of the page, its only `h1`. */
  title?: string;
  /** Sentence under the title. */
  lede?: ReactNode;
  /** Content of the header under the lede, such as the legend of the Couleurs page. */
  details?: ReactNode;
  /**
   * Whether the column is 1000 px wide at most, as the page of a component (SbButtonDocs mockup),
   * instead of 1040 px.
   *
   * @default false
   */
  narrow?: boolean;
  /** Sections of the page. */
  children?: ReactNode;
}

/**
 * Frame of a documentation page of the Storybook: white page, column of 1040 px at most (1000 px
 * when narrow), small capitals, title, lede and details, as in the SbWelcome, SbColors,
 * SbTypography and SbButtonDocs mockups. The
 * page stays in the light theme, whatever theme the toolbar picked for the stories, and keeps the
 * styles of the kit instead of those of Storybook. Without a title, small capitals or lede, the
 * header leaves them out.
 */
export function DocPage({
  eyebrow = '',
  title = '',
  lede,
  details,
  narrow = false,
  children,
}: DocPageProps) {
  const hasLede = !isEmptyNode(lede);
  const hasDetails = !isEmptyNode(details);
  const hasHeader = eyebrow !== '' || title !== '' || hasLede || hasDetails;

  return (
    <div className={joinClassNames([STORYBOOK_UNSTYLED_CLASS, lightTheme, styles.page])}>
      <article className={narrow ? styles.article.narrow : styles.article.regular}>
        {hasHeader && (
          <header className={styles.header}>
            {eyebrow !== '' && <span className={styles.eyebrow}>{eyebrow}</span>}
            {title !== '' && <h1 className={styles.title}>{title}</h1>}
            {hasLede && <p className={styles.lede}>{lede}</p>}
            {details}
          </header>
        )}
        {children}
      </article>
    </div>
  );
}
