import { joinClassNames } from '../../utils/classNames';
import { Icon } from '../Icon/Icon';
import * as styles from './Callout.css';
import { CALLOUT_ICONS, CALLOUT_ROLES } from './constants';
import type { CalloutTone } from './types';
import { getCalloutTone } from './utils';

/** Props of {@link Callout}. */
export interface CalloutProps {
  /** Message to show, such as "La démo ne répond pas pour le moment. Réessayez dans un instant." */
  message?: string;
  /**
   * Tone of the callout: `danger` for a failure, announced at once as an alert; `neutral` for a
   * state to wait out, announced politely as a status. An unknown tone renders `danger`.
   *
   * @default 'danger'
   */
  tone?: CalloutTone;
  /** Class added to the callout, to place it. */
  className?: string;
}

/**
 * Boxed message under the action it is about, such as the failure of "Essayer la démo", with
 * an icon of its tone. Unlike a banner, it sits inside the content, next to its action. Renders
 * nothing without a message, so it can stay in place and fill when the state comes.
 */
export function Callout({ message, tone, className }: CalloutProps) {
  const hasMessage = typeof message === 'string' && message.trim() !== '';
  if (!hasMessage) {
    return null;
  }
  const knownTone = getCalloutTone(tone);

  return (
    <div
      role={CALLOUT_ROLES[knownTone]}
      className={joinClassNames([styles.calloutRecipe({ tone: knownTone }), className])}
    >
      <Icon name={CALLOUT_ICONS[knownTone]} className={styles.icon} />
      <p className={styles.message}>{message}</p>
    </div>
  );
}
