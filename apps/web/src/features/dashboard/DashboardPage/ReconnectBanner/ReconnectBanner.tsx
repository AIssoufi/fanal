import { Icon } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import type { AccountResponse } from '../../../../api/types';
import { ResponsiveText } from '../../../../components/ResponsiveText/ResponsiveText';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { DASHBOARD_TEXTS } from '../../constants/texts';
import {
  formatReconnectAlert,
  formatShortReconnectAlert,
  sortDashboardAccounts,
} from '../../utils/accounts';
import * as styles from './ReconnectBanner.css';

/** Props of {@link ReconnectBanner}. */
export interface ReconnectBannerProps {
  /** Accounts of the workspace; nothing renders when none asks to be reconnected. */
  accounts?: readonly AccountResponse[];
  /** Current time, which tells the accounts that expire soon: now by default. */
  now?: Date;
  /**
   * IANA time zone of the user, whose calendar counts the days left.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /** Whether the user may reconnect an account, an admin, whom the banner leads to the accounts. */
  canReconnect?: boolean;
  /** Class added to the list of banners, to show it on a tablet or a phone only. */
  className?: string;
}

/**
 * The accounts to reconnect at the top of the dashboard of a tablet or a phone, from the
 * TabletHome and MobileHome mockups: one banner each, « La connexion au compte TikTok
 * lumen.atelier expire dans 5 jours. » on a tablet, « TikTok : la connexion expire dans 5 jours. »
 * on a phone. For an admin, the banner is a link to the Accounts screen, with « Reconnecter ».
 */
export function ReconnectBanner({
  accounts,
  now = new Date(),
  timeZone = DEFAULT_TIME_ZONE,
  canReconnect = false,
  className,
}: ReconnectBannerProps) {
  const { alerts } = sortDashboardAccounts({ accounts, now, timeZone });
  if (alerts.length === 0) {
    return null;
  }
  return (
    <div className={[styles.list, className].filter(Boolean).join(' ')}>
      {alerts.map((alert) => {
        const content = (
          <>
            <Icon name="alert" className={styles.icon} />
            <span className={styles.text}>
              <ResponsiveText
                wide={formatReconnectAlert(alert)}
                compact={formatShortReconnectAlert(alert)}
                from="tablet"
              />
            </span>
            {/* A space between the alert and the action, which a flex row does not draw, for the name. */}
            {canReconnect && (
              <>
                {' '}
                <strong className={styles.action}>{DASHBOARD_TEXTS.reconnect}</strong>
              </>
            )}
          </>
        );
        return canReconnect ? (
          <Link
            key={alert.account.id}
            to="/comptes"
            search={{ reconnecter: alert.account.id }}
            className={styles.banner}
          >
            {content}
          </Link>
        ) : (
          <p key={alert.account.id} className={styles.banner}>
            {content}
          </p>
        );
      })}
    </div>
  );
}
