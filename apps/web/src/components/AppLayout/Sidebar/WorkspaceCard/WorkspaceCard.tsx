import { Icon } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { Avatar } from '../../Avatar/Avatar';
import { PROFILE_LABEL } from '../../constants';
import type { SessionSummary } from '../../types';
import { formatConnectedAccounts, getProfileCardLabel, isName } from '../../utils';
import * as styles from './WorkspaceCard.css';

/** Props of {@link WorkspaceCard}. */
export interface WorkspaceCardProps {
  /** User and workspace to show. Renders nothing when neither has a name. */
  session?: SessionSummary;
}

/**
 * Card at the bottom of the sidebar: the workspace with its connected accounts, then the link to
 * the profile of the signed-in user.
 */
export function WorkspaceCard({ session }: WorkspaceCardProps) {
  const workspaceName = session?.workspaceName;
  const userName = session?.userName;
  const hasWorkspace = isName(workspaceName);
  const hasUser = isName(userName);
  if (!hasWorkspace && !hasUser) {
    return null;
  }
  const connectedAccounts = formatConnectedAccounts(session?.connectedAccountCount);

  return (
    <div className={styles.card}>
      {hasWorkspace && (
        <div className={styles.workspace}>
          <Avatar name={workspaceName} />
          <div className={styles.lines}>
            <span className={styles.workspaceName}>{workspaceName}</span>
            {connectedAccounts && <span className={styles.meta}>{connectedAccounts}</span>}
          </div>
        </div>
      )}
      {hasWorkspace && hasUser && <div className={styles.separator} />}
      {hasUser && (
        <Link to="/profil" aria-label={getProfileCardLabel(userName)} className={styles.profile}>
          <span className={styles.lines}>
            <span className={styles.userName}>{userName}</span>
            {/* The space keeps the visible text readable ("Camille Roux Mon profil"), which the
                accessible name holds; flex layout hides it. */}{' '}
            <span className={styles.meta}>{PROFILE_LABEL}</span>
          </span>
          <Icon name="chevronRight" className={styles.chevron} />
        </Link>
      )}
    </div>
  );
}
