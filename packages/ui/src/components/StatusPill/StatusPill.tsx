import { POST_STATUS_LABELS, type PostStatus } from '../../constants/postStatuses';
import { joinClassNames } from '../../utils/classNames';
import { isPostStatus } from '../../utils/postStatuses';
import { statusPillRecipe } from './StatusPill.css';

/** Props of {@link StatusPill}. */
export interface StatusPillProps {
  /**
   * State of the post. An unknown state, such as one the design system does not draw, renders
   * nothing.
   */
  status?: PostStatus;
  /** Class added to the pill, to place it. */
  className?: string;
}

/**
 * Short tag that writes the state of a post in full ("Publiée", "Programmée", "Brouillon"),
 * reinforced by its color and, for a draft, by a dashed outline.
 */
export function StatusPill({ status, className }: StatusPillProps) {
  if (!isPostStatus(status)) {
    return null;
  }
  return (
    <span className={joinClassNames([statusPillRecipe({ status }), className])}>
      {POST_STATUS_LABELS[status]}
    </span>
  );
}
