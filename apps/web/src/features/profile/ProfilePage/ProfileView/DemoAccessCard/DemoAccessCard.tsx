import { Card } from '@fanal/ui';

import { RolePill } from '../../../../../components/RolePill/RolePill';
import { REVIEW_LINES } from '../../../../team/constants/texts';
import { getReviewCell } from '../../../../team/utils/labels';
import { DEMO_PROFILE_TEXTS } from '../../../constants/texts';
import * as styles from './DemoAccessCard.css';

/** Props of {@link DemoAccessCard}. */
export interface DemoAccessCardProps {
  /** Role of the visitor in the workspace of the demo, from the session; no pill without it. */
  role?: unknown;
  /** Whether the posts of the visitor go through a review, from the session. */
  requiresReview?: boolean;
}

/**
 * Card « Votre accès à la démo » of the DemoProfile mockup: the role of Visiteur Démo in a pill,
 * whether their posts go through a review, and what they may do, nothing of which leaves for the
 * networks. The review line follows the team: « Lit les publications, sans en créer » for a
 * viewer.
 */
export function DemoAccessCard({ role, requiresReview = false }: DemoAccessCardProps) {
  const reviewLine = REVIEW_LINES[getReviewCell({ role, requiresReview, canManage: false })];

  return (
    <Card title={DEMO_PROFILE_TEXTS.accessTitle}>
      <div className={styles.role}>
        <RolePill role={role} />
        {reviewLine && <p className={styles.review}>{reviewLine}</p>}
      </div>
      <p className={styles.text}>{DEMO_PROFILE_TEXTS.access}</p>
    </Card>
  );
}
