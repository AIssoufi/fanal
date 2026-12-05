import { useSuspenseQuery } from '@tanstack/react-query';
import { useId } from 'react';

import { accountsQueryOptions } from '../../../api/accounts';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { ACCOUNTS_TEXTS } from '../constants/texts';
import { formatAccountsSummary, formatPublishedLabel } from '../utils/summary';
import { AccountCard } from './AccountCard/AccountCard';
import { AddAccountTile } from './AddAccountTile/AddAccountTile';
import * as styles from './ConnectedAccounts.css';

/** Props of {@link ConnectedAccounts}. */
export interface ConnectedAccountsProps {
  /**
   * Whether the user connects accounts, as an admin: the tile « Ajouter un compte » then ends the
   * grid.
   *
   * @default false
   */
  canConnect?: boolean;
  /** Called when the admin chooses « Ajouter un compte », to open the ConnectAccount dialog. */
  onConnect?: () => void;
}

/**
 * « Comptes connectés » section of the Accounts mockup: how many accounts the workspace has and
 * how many need to be reconnected, then a card per account, in the order of the networks, with
 * its activity of the month in the time zone of the user. The accounts come from the query that
 * the route loaded; a read that fails reaches the server error page.
 */
export function ConnectedAccounts({ canConnect = false, onConnect }: ConnectedAccountsProps) {
  const { data } = useSuspenseQuery(accountsQueryOptions());
  const timeZone = useUserTimeZone();
  const titleId = useId();
  const accounts = data.items;
  const publishedLabel = formatPublishedLabel({ timeZone });

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {ACCOUNTS_TEXTS.title}
        </h2>
        <span className={styles.summary}>{formatAccountsSummary(accounts)}</span>
      </div>
      <ul className={styles.grid}>
        {accounts.map((account) => (
          <li key={account.id}>
            <AccountCard account={account} publishedLabel={publishedLabel} />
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
