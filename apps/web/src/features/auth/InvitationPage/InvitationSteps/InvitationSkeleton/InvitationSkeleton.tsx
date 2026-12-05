import { visuallyHidden } from '@fanal/ui';

import { INVITATION_TEXTS } from '../../constants';
import {
  FIELD_IDS,
  INVITER_WIDTH,
  LABEL_WIDTH,
  SUBTITLE_WIDTH,
  TITLE_WIDTH,
  WORKSPACE_WIDTH,
} from './constants';
import * as styles from './InvitationSkeleton.css';

/**
 * Skeleton of the page of an invitation while the API reads it, from the Invitation mockup: the
 * bars of the title and of who invites, the summary with the square of the workspace, two fields
 * and the button. Screen readers hear « Lecture de l’invitation… » once, from its status.
 */
export function InvitationSkeleton() {
  return (
    <div role="status" aria-live="polite" className={styles.skeleton}>
      <span className={visuallyHidden}>{INVITATION_TEXTS.loading}</span>
      <span
        aria-hidden="true"
        className={styles.bar({ size: 'title' })}
        style={{ width: TITLE_WIDTH }}
      />
      <span aria-hidden="true" className={styles.bar()} style={{ width: SUBTITLE_WIDTH }} />
      <div aria-hidden="true" className={styles.summary}>
        <span className={styles.bar({ size: 'square' })} />
        <span className={styles.names}>
          <span className={styles.bar()} style={{ width: WORKSPACE_WIDTH }} />
          <span className={styles.bar({ size: 'caption' })} style={{ width: INVITER_WIDTH }} />
        </span>
      </div>
      {FIELD_IDS.map((id) => (
        <div key={id} aria-hidden="true" className={styles.field}>
          <span className={styles.bar({ size: 'caption' })} style={{ width: LABEL_WIDTH }} />
          <span className={styles.bar({ size: 'control' })} />
        </div>
      ))}
      <span aria-hidden="true" className={styles.bar({ size: 'control' })} />
    </div>
  );
}
