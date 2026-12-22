import { createElement, type ReactNode, type Ref } from 'react';

import { joinClassNames } from '../../utils/classNames';
import { isEmptyNode } from '../../utils/nodes';
import * as styles from './Card.css';
import type { CardHeadingLevel, CardTone } from './types';
import { getCardHeadingTag } from './utils';

/** Props of {@link Card}. */
export interface CardProps {
  /** Title of the section, such as "Programmation". The head is left out without title nor meta. */
  title?: string;
  /** Short information on the right of the title, such as the time zone "Europe/Paris". */
  meta?: ReactNode;
  /**
   * Level of the title: `2` right under the page title, `3` inside another section. An unknown
   * level falls back to `2`.
   *
   * @default 2
   */
  headingLevel?: CardHeadingLevel;
  /**
   * Tone of the card: `nav` for the dark "Conseil" insets. An unknown tone renders the default.
   *
   * @default 'default'
   */
  tone?: CardTone;
  /**
   * Ref of the title, for a page that moves the focus to it once the control that held it is
   * gone. The title then takes the focus from a script, never from the Tab key.
   */
  titleRef?: Ref<HTMLHeadingElement>;
  /** Class added to the card, to place it in its page. */
  className?: string;
  /** Content of the section. */
  children?: ReactNode;
}

/**
 * Container of a page section about one topic ("Publier sur", "Contenu", "Programmation"), with
 * an optional head that holds its title and a meta on the right. Use CardStat for key figures.
 */
export function Card({
  title,
  meta,
  headingLevel = 2,
  tone = 'default',
  titleRef,
  className,
  children,
}: CardProps) {
  const headingTag = getCardHeadingTag(headingLevel);
  const hasTitle = typeof title === 'string' && title.trim() !== '';
  const hasMeta = !isEmptyNode(meta);
  const hasHead = hasTitle || hasMeta;

  return (
    <section className={joinClassNames([styles.cardRecipe({ tone }), className])}>
      {hasHead && (
        <div className={styles.head}>
          {hasTitle &&
            createElement(
              headingTag,
              {
                ref: titleRef,
                tabIndex: titleRef === undefined ? undefined : -1,
                className: styles.title,
              },
              title,
            )}
          {hasMeta && <span className={styles.meta}>{meta}</span>}
        </div>
      )}
      {children}
    </section>
  );
}
