import { buttonRecipe, isNetwork, NetworkBadge, NETWORKS } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';

import type { AccountResponse } from '../../../../api/types';
import { ACCOUNTS_TEXTS } from '../../constants/texts';
import { isExpiredAccount } from '../../utils/summary';
import * as styles from './AccountCard.css';

/** Class of the link « Paramètres », drawn as a secondary button. */
const SETTINGS_CLASS_NAME = buttonRecipe({ variant: 'secondary' });

/** Separator of the network and the handle, as in the mockup. */
const META_SEPARATOR = ' · ';

/** Props of {@link AccountCard}. */
export interface AccountCardProps {
  /** Account to show. Nothing renders without it. */
  account?: AccountResponse;
  /** Label of the count of the posts published this month, such as « Publiées en déc. ». */
  publishedLabel?: string;
}

/**
 * Card of a social account of the Accounts mockup: the badge of its network, its name, its
 * network and handle, its status, the posts published on it this month and its scheduled posts,
 * and « Paramètres », which opens its settings. An account to reconnect shows a warm outline
 * and « Connexion expirée ». Must be rendered inside a router, for its link.
 */
export function AccountCard({
  account,
  publishedLabel = ACCOUNTS_TEXTS.publishedIn,
}: AccountCardProps) {
  const nameId = useId();
  if (!account) {
    return null;
  }
  const tone = isExpiredAccount(account) ? 'expired' : 'connected';
  const networkName = isNetwork(account.network) ? NETWORKS[account.network].name : '';
  const meta = [networkName, account.handle].filter(Boolean).join(META_SEPARATOR);

  return (
    <article className={styles.card[tone]} aria-labelledby={nameId}>
      <div className={styles.head}>
        <NetworkBadge network={account.network} />
        <div className={styles.names}>
          <h3 id={nameId} className={styles.name}>
            {account.display_name}
          </h3>
          <p className={styles.meta}>{meta}</p>
        </div>
      </div>
      <p className={styles.status[tone]}>
        <span className={styles.dot[tone]} aria-hidden="true" />
        {tone === 'expired' ? ACCOUNTS_TEXTS.expired : ACCOUNTS_TEXTS.connected}
      </p>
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
      <div className={styles.actions}>
        <Link
          to="/comptes/$accountId"
          params={{ accountId: account.id }}
          className={SETTINGS_CLASS_NAME}
          aria-describedby={nameId}
        >
          {ACCOUNTS_TEXTS.settings}
        </Link>
      </div>
    </article>
  );
}
