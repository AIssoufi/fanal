import { Button, buttonRecipe, NetworkBadge } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';

import type { AccountResponse } from '../../../../api/types';
import { ConnectionStatus } from '../../ConnectionStatus/ConnectionStatus';
import { ACCOUNTS_TEXTS } from '../../constants/texts';
import type { ConnectionState } from '../../types';
import { formatCardState, needsReconnection, readConnectionState } from '../../utils/expiry';
import { formatAccountMeta } from '../../utils/networks';
import * as styles from './AccountCard.css';

/** Class of the link « Paramètres », drawn as a secondary button. */
const SETTINGS_CLASS_NAME = buttonRecipe({ variant: 'secondary' });

/** Props of {@link AccountCard}. */
export interface AccountCardProps {
  /** Account to show. Nothing renders without it. */
  account?: AccountResponse;
  /** Label of the count of the posts published this month, such as « Publiées en déc. ». */
  publishedLabel?: string;
  /**
   * How the connection of the account stands, in the time zone of the user. Without it, the card
   * reads it from the account now, in Paris.
   */
  connectionState?: ConnectionState;
  /**
   * Whether the user manages the accounts, as an admin: « Paramètres » then shows on every
   * account, and « Reconnecter » on an account that expired or expires soon.
   *
   * @default false
   */
  canManage?: boolean;
  /** Called with the account when the admin chooses « Reconnecter », to open the Reconnect dialog. */
  onReconnect?: (account: AccountResponse) => void;
}

/**
 * Card of a social account of the Accounts mockup: the badge of its network, its name, its
 * network and handle, its status, the posts published on it this month and its scheduled posts,
 * and, for an admin, « Paramètres », which opens its settings. An account that expired or expires
 * soon shows a warm outline, « Connexion expirée » or « Connexion expire dans 5 jours », and
 * « Reconnecter » for an admin. Must be rendered inside a router, for its link.
 */
export function AccountCard({
  account,
  publishedLabel = ACCOUNTS_TEXTS.publishedIn,
  connectionState,
  canManage = false,
  onReconnect,
}: AccountCardProps) {
  const nameId = useId();
  if (!account) {
    return null;
  }
  const state = connectionState ?? readConnectionState({ account });
  const isToReconnect = needsReconnection(state);
  const tone = isToReconnect ? 'expired' : 'connected';
  const showsReconnect = canManage && isToReconnect;

  return (
    <article className={styles.card[tone]} aria-labelledby={nameId}>
      <div className={styles.head}>
        <NetworkBadge network={account.network} />
        <div className={styles.names}>
          <h3 id={nameId} className={styles.name}>
            {account.display_name}
          </h3>
          <p className={styles.meta}>{formatAccountMeta(account)}</p>
        </div>
      </div>
      <ConnectionStatus state={state} label={formatCardState(state)} />
      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt className={styles.statLabel}>{publishedLabel}</dt>
          <dd className={styles.statValue}>{account.published_this_month}</dd>
        </div>
        <div className={styles.stat}>
          <dt className={styles.statLabel}>{ACCOUNTS_TEXTS.scheduled}</dt>
          <dd className={styles.statValue}>{account.scheduled}</dd>
        </div>
      </dl>
      {canManage && (
        <div className={styles.actions}>
          {showsReconnect && (
            <Button
              variant="primary"
              aria-describedby={nameId}
              onClick={() => {
                onReconnect?.(account);
              }}
            >
              {ACCOUNTS_TEXTS.reconnect}
            </Button>
          )}
          <Link
            to="/comptes/$accountId"
            params={{ accountId: account.id }}
            className={SETTINGS_CLASS_NAME}
            aria-describedby={nameId}
          >
            {ACCOUNTS_TEXTS.settings}
          </Link>
        </div>
      )}
    </article>
  );
}
