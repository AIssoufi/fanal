import type { ReactNode } from 'react';

import { joinClassNames } from '../../utils/classNames';
import { Icon } from '../Icon/Icon';
import * as styles from './Callout.css';
import { CALLOUT_ICONS, CALLOUT_ROLES } from './constants';
import type { CalloutTone } from './types';
import { getCalloutTone, isText } from './utils';

/** Props of {@link Callout}. */
export interface CalloutProps {
  /** Message to show, such as "La démo ne répond pas pour le moment. Réessayez dans un instant." */
  message?: string;
  /** Short line above the message, in semibold, such as "Démo partagée". None by default. */
  title?: string;
  /**
   * Tone of the callout: `danger` for a failure, announced at once as an alert; `neutral` for a
   * state to wait out and `info` for a lasting fact, both announced politely as a status. An
   * unknown tone renders `danger`.
   *
   * @default 'danger'
   */
  tone?: CalloutTone;
  /** Class added to the callout, to place it. */
  className?: string;
  /** What to do next, under the message, such as a link « Aller à la connexion ». */
  children?: ReactNode;
}

/**
 * Boxed message under the action it is about, such as the failure of "Essayer la démo", with
 * an icon of its tone, an optional title and what to do next under the message. Unlike a banner, it sits inside the content, next to
 * its action. Renders nothing without a message, so it can stay in place and fill when the state
 * comes.
 */
export function Callout({ message, title, tone, className, children }: CalloutProps) {
  if (!isText(message)) {
    return null;
  }
  const knownTone = getCalloutTone(tone);

  return (
    <div
      role={CALLOUT_ROLES[knownTone]}
      className={joinClassNames([styles.calloutRecipe({ tone: knownTone }), className])}
    >
      <Icon name={CALLOUT_ICONS[knownTone]} className={styles.icon} />
      <div className={styles.texts}>
        {isText(title) && <p className={styles.title}>{title}</p>}
        <p className={styles.message}>{message}</p>
        {children}
      </div>
    </div>
  );
}
