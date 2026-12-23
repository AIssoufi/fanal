import { useSuspenseQuery } from '@tanstack/react-query';
import { useId } from 'react';

import { accountsQueryOptions } from '../../../api/accounts';
import type { AccountResponse } from '../../../api/types';
import { DemoLockedNotice } from '../../../components/DemoLockedNotice/DemoLockedNotice';
import { useIsDemoSession } from '../../../hooks/useIsDemoSession/useIsDemoSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { ACCOUNTS_TEXTS } from '../constants/texts';
import { readConnectionState } from '../utils/expiry';
import { formatAccountsSummary, formatPublishedLabel } from '../utils/summary';
import { AccountCard } from './AccountCard/AccountCard';
import { AddAccountTile } from './AddAccountTile/AddAccountTile';
import * as styles from './ConnectedAccounts.css';

/** Props of {@link ConnectedAccounts}. */
export interface ConnectedAccountsProps {
  /**
   * Whether the user connects accounts, as an admin: the tile « Ajouter un compte » then ends the
   * grid, and « Reconnecter » shows on the accounts that expired or expire soon.
   *
   * @default false
   */
  canConnect?: boolean;
  /** Called when the admin chooses « Ajouter un compte », to open the ConnectAccount dialog. */
  onConnect?: () => void;
  /** Called with an account when the admin chooses its « Reconnecter », to open the Reconnect dialog. */
  onReconnect?: (account: AccountResponse) => void;
}

/**
 * « Comptes connectés » section of the Accounts mockup: how many accounts the workspace has and
 * how many need to be reconnected, as expired or expiring within a week, then a card per account,
 * in the order of the networks, with its activity of the month and its days left in the time zone
 * of the user. In the demo, a sentence above the cards tells that the accounts do not change. The
 * accounts come from the query that the route loaded; a read that fails reaches the server error
 * page.
 */
export function ConnectedAccounts({
  canConnect = false,
  onConnect,
  onReconnect,
}: ConnectedAccountsProps) {
  const { data } = useSuspenseQuery(accountsQueryOptions());
  const timeZone = useUserTimeZone();
  const isDemo = useIsDemoSession();
  const titleId = useId();
  const now = new Date();
  const accounts = data.items.map((account) => ({
    account,
    state: readConnectionState({ account, now, timeZone }),
  }));
  const publishedLabel = formatPublishedLabel({ now, timeZone });

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {ACCOUNTS_TEXTS.title}
        </h2>
        <span className={styles.summary}>
          {formatAccountsSummary(accounts.map(({ state }) => state))}
        </span>
      </div>
      {isDemo && <DemoLockedNotice outlined>{ACCOUNTS_TEXTS.demoLocked}</DemoLockedNotice>}
      <ul className={styles.grid}>
        {accounts.map(({ account, state }) => (
          <li key={account.id}>
            <AccountCard
              account={account}
              publishedLabel={publishedLabel}
              connectionState={state}
              canManage={canConnect}
              onReconnect={onReconnect}
            />
          </li>
        ))}
        {canConnect && (
          <li>
            <AddAccountTile onClick={onConnect} />
          </li>
        )}
      </ul>
    </section>
  );
}
