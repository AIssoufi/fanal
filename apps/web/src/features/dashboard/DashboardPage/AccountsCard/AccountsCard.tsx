import { Card, Icon } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import type { AccountResponse } from '../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { DASHBOARD_TEXTS } from '../../constants/texts';
import {
  formatReconnectAlert,
  formatUpToDateLine,
  sortDashboardAccounts,
} from '../../utils/accounts';
import * as styles from './AccountsCard.css';

/** Props of {@link AccountsCard}. */
export interface AccountsCardProps {
  /** Accounts of the workspace. Without accounts, the card says that none is connected. */
  accounts?: readonly AccountResponse[];
  /** Current time, which tells the accounts that expire soon: now by default. */
  now?: Date;
  /**
   * IANA time zone of the user, whose calendar counts the days left.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /** Whether the user may reconnect an account, an admin, which shows « Reconnecter ». */
  canReconnect?: boolean;
  /** Class added to the card, to place it in the page. */
  className?: string;
}

/**
 * « Comptes » of the Dashboard mockup: an alert for each account that expired or expires within a
 * week, with « Reconnecter », which leads an admin to the Accounts screen, then how many other
 * accounts are connected and up to date.
 */
export function AccountsCard({
  accounts,
  now = new Date(),
  timeZone = DEFAULT_TIME_ZONE,
  canReconnect = false,
  className,
}: AccountsCardProps) {
  const { alerts, upToDate } = sortDashboardAccounts({ accounts, now, timeZone });
  const line = formatUpToDateLine({ upToDate, hasAlerts: alerts.length > 0 });

  return (
    <Card title={DASHBOARD_TEXTS.accountsTitle} className={className}>
      {alerts.map((alert) => (
        <div key={alert.account.id} className={styles.alert}>
          <Icon name="alert" className={styles.icon} />
          <span>
            {formatReconnectAlert(alert)}
            {canReconnect && (
              <>
                {' '}
                <Link
                  to="/comptes"
                  search={{ reconnecter: alert.account.id }}
                  className={styles.reconnect}
                >
                  {DASHBOARD_TEXTS.reconnect}
                </Link>
              </>
            )}
          </span>
        </div>
      ))}
      {line !== '' && <p className={styles.line}>{line}</p>}
    </Card>
  );
}
