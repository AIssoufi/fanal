import type { ReactNode, Ref } from 'react';

import * as styles from './PageHeader.css';

/** Props of {@link PageHeader}. */
export interface PageHeaderProps {
  /** Title of the page, its only first-level heading, such as "Brouillons". */
  title: string;
  /**
   * Short text above the title, which tells the section of the page, such as "Publications", or
   * the day on the dashboard.
   */
  eyebrow?: ReactNode;
  /** Actions on the right of the title, such as the "Enregistrer" button. */
  actions?: ReactNode;
  /**
   * Short sentence under the actions, which tells what the primary one leads to, such as « Un
   * administrateur relira cette publication avant son envoi. ». Shown only with actions.
   */
  actionsNote?: ReactNode;
  /** Id of that sentence, for the button it describes (`aria-describedby`). */
  actionsNoteId?: string;
  /**
   * Reference to the title, which can take the focus, for a page that sends it there, such as
   * after a deletion that removed the focused button.
   */
  titleRef?: Ref<HTMLHeadingElement>;
}

/**
 * Header of a page of the app, from the Profile and Drafts mockups: a short text above the title,
 * and the actions of the page on the right, which wrap under the title on a narrow screen, with
 * an optional sentence under them. On a phone, the title is smaller and closer to the text above
 * it, as in the mobile mockups.
 */
export function PageHeader({
  title,
  eyebrow,
  actions,
  actionsNote,
  actionsNoteId,
  titleRef,
}: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.titles}>
        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
        <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
          {title}
        </h1>
      </div>
      {actions && (
        <div className={styles.side}>
          <div className={styles.actions}>{actions}</div>
          {actionsNote && (
            <p id={actionsNoteId} className={styles.actionsNote}>
              {actionsNote}
            </p>
          )}
        </div>
      )}
    </header>
  );
}
