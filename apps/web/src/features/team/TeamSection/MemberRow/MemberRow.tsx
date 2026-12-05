import { Callout } from '@fanal/ui';
import { useId } from 'react';

import type { MemberResponse, Role } from '../../../../api/types';
import { Avatar } from '../../../../components/Avatar/Avatar';
import { CheckboxField } from '../../../../components/CheckboxField/CheckboxField';
import { RolePill } from '../../../../components/RolePill/RolePill';
import { REVIEW_LINES, ROLE_CHANGE_TEXTS, TEAM_TEXTS } from '../../constants/texts';
import { getReviewCell } from '../../utils/labels';
import { formatRoleLabel, getMemberName, getRoleCell } from '../../utils/roleChange';
import * as styles from './MemberRow.css';
import { RoleSelect } from './RoleSelect/RoleSelect';

/** Props of {@link MemberRow}. */
export interface MemberRowProps {
  /** Member to show. The row renders nothing without one. */
  member?: MemberResponse;
  /**
   * Whether the member is the signed-in user, whose initials take the signal color and whose name
   * ends with « (vous) ».
   *
   * @default false
   */
  isSelf?: boolean;
  /**
   * Whether the signed-in user may change the team: an admin, who then changes the role of the
   * members in a menu and ticks the review of an editor.
   *
   * @default false
   */
  canManage?: boolean;
  /**
   * Whether the workspace has a single admin: on their own row, that admin keeps their pill, with
   * a hint that tells why.
   *
   * @default false
   */
  isSoleAdmin?: boolean;
  /**
   * Whether the change of the role of the member is on its way, which makes the menu wait.
   *
   * @default false
   */
  isSavingRole?: boolean;
  /**
   * Whether the API kept the member admin because the workspace would lose its last one (409
   * `last-admin`): the reason shows under the row.
   *
   * @default false
   */
  isLastAdmin?: boolean;
  /** Called with the role chosen in the menu of the member. */
  onRoleChange?: (role: Role) => void;
  /** Called with the new review when an admin ticks or unticks the box of the member. */
  onReviewChange?: (requiresReview: boolean) => void;
}

/**
 * Member of the « Équipe » list of the TeamRoles mockup: initials, name and address, role, then
 * the review. An admin changes the role of a member in a menu, « Rôle de Hugo Martin », and ticks
 * the review of an editor, whose box is described by the name of the member; the others read a
 * pill and a line. A viewer « Lit les publications, sans en créer ». On a phone, the menu and the
 * box take the width of the row, under the name, as on the cards of the MobileTeamRoles mockup.
 */
export function MemberRow({
  member,
  isSelf = false,
  canManage = false,
  isSoleAdmin = false,
  isSavingRole = false,
  isLastAdmin = false,
  onRoleChange,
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
  const roleCell = getRoleCell({ role: member.role, canManage, isSelf, isSoleAdmin });

  return (
    <li className={styles.row}>
      <div className={styles.main}>
        <Avatar name={member.name} size="list" tone={isSelf ? 'signal' : 'tint'} />
        <div className={styles.identity}>
          <span id={nameId} className={styles.name}>
            {member.name}
            {isSelf && <span className={styles.self}>{` ${TEAM_TEXTS.self}`}</span>}
          </span>
          <span className={styles.email}>{member.email}</span>
        </div>
        <div className={styles.role}>
          {roleCell === 'menu' && (
            <RoleSelect
              label={formatRoleLabel({ name: getMemberName(member), isSelf })}
              value={member.role}
              isSaving={isSavingRole}
              onChange={onRoleChange}
            />
          )}
          {roleCell === 'soleAdmin' && (
            <div className={styles.soleAdmin}>
              <RolePill role={member.role} />
              <span className={styles.hint}>{ROLE_CHANGE_TEXTS.soleAdmin}</span>
            </div>
          )}
          {roleCell === 'pill' && <RolePill role={member.role} />}
        </div>
        <div className={styles.review}>
          {reviewCell === 'toggle' ? (
            <CheckboxField
              size="label"
              checked={member.requires_review}
              aria-describedby={nameId}
              onChange={(event) => onReviewChange?.(event.target.checked)}
            >
              {TEAM_TEXTS.reviewRequired}
            </CheckboxField>
          ) : (
            REVIEW_LINES[reviewCell]
          )}
        </div>
      </div>
      {isLastAdmin && <Callout tone="danger" message={ROLE_CHANGE_TEXTS.lastAdmin} />}
    </li>
  );
}
