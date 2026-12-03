import { joinClassNames } from '../../utils/classNames';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/types';
import * as styles from './Banner.css';
import type { BannerTone } from './types';
import { getBannerTone } from './utils';

/** Props of {@link Banner}. */
export interface BannerProps {
  /** State to report, such as "Connexion perdue. Vos modifications restent sur cet appareil…". */
  message?: string;
  /**
   * Tone of the banner: `notice` for a lasting state, `success` for a state that is over. An
   * unknown tone renders the `notice` look.
   *
   * @default 'notice'
   */
  tone?: BannerTone;
  /** Icon before the message, such as `wifiOff` or `check`. Decorative. */
  icon?: IconName;
  /** Text of the action, such as "Réessayer". The action is left out without it. */
  actionLabel?: string;
  /** Called when the user presses the action. */
  onAction?: () => void;
  /** Class added to the banner, to place it. */
  className?: string;
}

/**
 * Full-width notice of a state of the app, such as a lost connection, announced politely
 * (`role="status"`), with an optional icon and action. Unlike a toast, it stays while the state
 * lasts. Renders nothing without a message.
 */
export function Banner({ message, tone, icon, actionLabel, onAction, className }: BannerProps) {
  const hasMessage = typeof message === 'string' && message.trim() !== '';
  if (!hasMessage) {
    return null;
  }
  const hasAction = typeof actionLabel === 'string' && actionLabel.trim() !== '';

  return (
    <div
      role="status"
      className={joinClassNames([styles.bannerRecipe({ tone: getBannerTone(tone) }), className])}
    >
      <Icon name={icon} className={styles.icon} />
      <span className={styles.message}>{message}</span>
      {hasAction && (
        <button type="button" className={styles.action} onClick={() => onAction?.()}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
