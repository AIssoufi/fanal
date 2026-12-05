import { Avatar } from '../../../../components/Avatar/Avatar';
import { getRoleLabel } from '../../../../utils/roles';
import { stripBlanks } from '../../utils/rules';
import { INVITATION_TEXTS } from '../constants';
import { getRoleSummary } from '../utils';
import * as styles from './InvitationSummary.css';

/** Props of {@link InvitationSummary}. */
export interface InvitationSummaryProps {
  /** Name of the workspace to join, such as "Maison Lumen". */
  workspaceName?: string;
  /** Name of the admin who invites; none once their account is gone. */
  invitedBy?: string | null;
  /** Role of the invitation, of any type: an unknown one leaves out the role. */
  role?: unknown;
  /**
   * Whether the posts of the member will go through a review, which the sentence of an editor
   * tells.
   *
   * @default false
   */
  requiresReview?: boolean;
}

/**
 * Summary of an invitation under the title of the Invitation mockup: the rounded square of the
 * workspace with its initials, its name, « Invitation de Camille Roux », then the role in
 * semibold and what it allows. Each line goes when its data is missing; nothing renders without
 * a workspace nor a role.
 */
export function InvitationSummary({
  workspaceName = '',
  invitedBy,
  role,
  requiresReview = false,
}: InvitationSummaryProps) {
  const workspace = stripBlanks(workspaceName);
  const inviter = stripBlanks(invitedBy ?? '');
  const roleLabel = getRoleLabel(role);
  const roleSummary = getRoleSummary({ role, requiresReview });
  const hasWorkspace = workspace !== '';
  const hasRole = roleLabel !== '';
  if (!hasWorkspace && !hasRole) {
    return null;
  }

  return (
    <div className={styles.summary}>
      {hasWorkspace && (
        <div className={styles.workspace}>
          <Avatar name={workspace} size="lg" shape="square" />
          <span className={styles.names}>
            <span className={styles.workspaceName}>{workspace}</span>
            {inviter !== '' && (
              <span className={styles.inviter}>
                {INVITATION_TEXTS.invitationFrom} {inviter}
              </span>
            )}
          </span>
        </div>
      )}
      {hasRole && (
        <div className={styles.role}>
          <dl className={styles.roleLine}>
            <dt className={styles.roleTerm}>{INVITATION_TEXTS.roleLabel}</dt>
            <dd className={styles.roleName}>{roleLabel}</dd>
          </dl>
          {roleSummary !== undefined && <p className={styles.roleSummary}>{roleSummary}</p>}
        </div>
      )}
    </div>
  );
}
