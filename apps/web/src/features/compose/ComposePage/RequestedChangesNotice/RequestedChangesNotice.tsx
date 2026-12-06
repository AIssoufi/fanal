import { Icon } from '@fanal/ui';

import type { PostEventResponse } from '../../../../api/types';
import { formatRequestedChangesTitle, readRequestedChangesComment } from '../../utils/review';
import * as styles from './RequestedChangesNotice.css';

/** Props of {@link RequestedChangesNotice}. */
export interface RequestedChangesNoticeProps {
  /** Request of changes that sent the post back; nothing renders without it. */
  request?: PostEventResponse | null;
}

/**
 * Banner at the top of the editor of a post sent back by an admin, from the ScreenTexts mockup:
 * « Modifications demandées par Camille Roux », then the comment of the admin in a quote, as it
 * was written. A request without a comment shows the title alone.
 */
export function RequestedChangesNotice({ request }: RequestedChangesNoticeProps) {
  if (!request) {
    return null;
  }
  const comment = readRequestedChangesComment(request);

  return (
    <div role="status" className={styles.notice}>
      <p className={styles.title}>
        <Icon name="alert" className={styles.icon} />
        {formatRequestedChangesTitle(request)}
      </p>
      {comment !== undefined && <blockquote className={styles.comment}>{comment}</blockquote>}
    </div>
  );
}
