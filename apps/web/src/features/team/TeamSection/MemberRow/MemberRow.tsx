import { useId } from 'react';

import type { MemberResponse } from '../../../../api/types';
import { Avatar } from '../../../../components/Avatar/Avatar';
import { CheckboxField } from '../../../../components/CheckboxField/CheckboxField';
import { TEAM_TEXTS } from '../../constants/texts';
import { getRoleLabel } from '../../../../utils/roles';
import { getReviewCell } from '../../utils/labels';
import * as styles from './MemberRow.css';

/** Props of {@link MemberRow}. */
export interface MemberRowProps {
  /** Member to show. The row renders nothing without one. */
  member?: MemberResponse;
  /**
   * Whether the member is the signed-in user, whose initials take the signal color.
   *
   * @default false
   */
  isSelf?: boolean;
  /**
   * Whether the signed-in user may change the team: an admin, who then ticks the review of an
   * editor.
   *
   * @default false
   */
  canManage?: boolean;
  /** Called with the new review when an admin ticks or unticks the box of the member. */
  onReviewChange?: (requiresReview: boolean) => void;
}

/**
 * Member of the "Équipe" list of the Accounts mockup: initials, name and address, role in a
 * pill, then the review. An admin ticks the review of an editor, "Validation requise avant
 * publication", whose box is described by the name of the member; the others read whether it is
 * required. An admin "Publie sans validation"; a viewer publishes nothing, so their cell stays
 * empty.
 */
export function MemberRow({
  member,
  isSelf = false,
  canManage = false,
  onReviewChange,
}: MemberRowProps) {
  const nameId = useId();
  if (!member) {
    return null;
  }

  const reviewCell = getReviewCell({
    role: member.role,
    requiresReview: member.requires_review,
    canManage,
  });
  const roleLabel = getRoleLabel(member.role);

  return (
    <li className={styles.row}>
      <Avatar name={member.name} size="list" tone={isSelf ? 'signal' : 'tint'} />
      <div className={styles.identity}>
        <span id={nameId} className={styles.name}>
          {member.name}
        </span>
        <span className={styles.email}>{member.email}</span>
      </div>
      {roleLabel !== '' && (
        <span className={styles.rolePill({ admin: member.role === 'admin' })}>{roleLabel}</span>
      )}
      <div className={styles.review}>
        {reviewCell === 'toggle' && (
          <CheckboxField
            size="label"
            checked={member.requires_review}
            aria-describedby={nameId}
            onChange={(event) => onReviewChange?.(event.target.checked)}
          >
            {TEAM_TEXTS.reviewRequired}
          </CheckboxField>
        )}
        {reviewCell === 'required' && TEAM_TEXTS.reviewRequired}
        {reviewCell === 'free' && TEAM_TEXTS.noReview}
      </div>
    </li>
  );
}
