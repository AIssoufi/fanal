import { PILL_STATUS_LABELS, type PillStatus } from '../../constants/postStatuses';
import { joinClassNames } from '../../utils/classNames';
import { isPillStatus } from '../../utils/postStatuses';
import { statusPillRecipe } from './StatusPill.css';

/** Props of {@link StatusPill}. */
export interface StatusPillProps {
  /**
   * State of the post, a drawn one or a state of a review (`pending_review`,
   * `changes_requested`). An unknown state renders nothing.
   */
  status?: PillStatus;
  /** Class added to the pill, to place it. */
  className?: string;
}

/**
 * Short tag that writes the state of a post in full ("Publiée", "Programmée", "Brouillon",
 * "À valider", "Modifications demandées"), reinforced by its color and, for a draft, by a dashed
 * outline.
 */
export function StatusPill({ status, className }: StatusPillProps) {
  if (!isPillStatus(status)) {
    return null;
  }
  return (
    <span className={joinClassNames([statusPillRecipe({ status }), className])}>
      {PILL_STATUS_LABELS[status]}
    </span>
  );
}
