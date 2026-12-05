import { Icon, isPillStatus, StatusPill } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import type { PostStatus } from '../../../../api/types';
import { REVIEW_TEXTS } from '../../constants/texts';
import * as styles from './ReviewHeader.css';

/** Props of {@link ReviewHeader}. */
export interface ReviewHeaderProps {
  /** Name of the post, such as "Nouvelles suspensions"; empty by default. */
  title?: string;
  /** Status of the post, shown in its pill; a status without one shows none. */
  status?: PostStatus;
  /** Who submitted the post and when it goes out; left out when empty. */
  line?: string;
}

/**
 * Head of the Review screen, from the Review mockup: the way back to the dashboard, the name of
 * the post with its status, then who submitted it and when it goes out.
 */
export function ReviewHeader({ title = '', status, line = '' }: ReviewHeaderProps) {
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.back}>
        <Icon name="chevronLeft" />
        {REVIEW_TEXTS.back}
      </Link>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>{title}</h1>
        {isPillStatus(status) && <StatusPill status={status} />}
      </div>
      {line !== '' && <p className={styles.line}>{line}</p>}
    </header>
  );
}
