import { Icon, type IconName } from '@fanal/ui';
import type { ReactNode } from 'react';

import { useFocusOnMount } from '../../../hooks/useFocusOnMount/useFocusOnMount';
import * as styles from './StatusStep.css';

/** Props of {@link StatusStep}. */
export interface StatusStepProps {
  /** Icon of the round mark above the title, such as `mail`. The mark is left out without it. */
  icon?: IconName;
  /** Title of the step, such as "Vérifiez votre boîte mail": the heading of the page. */
  title?: string;
  /** Text under the title. */
  description?: ReactNode;
  /**
   * Whether the title takes the focus when it appears, as when the step replaces another one.
   *
   * @default false
   */
  autoFocus?: boolean;
  /** Actions and messages under the text, such as "Renvoyer le lien". */
  children?: ReactNode;
}

/**
 * Step of an account page that tells what happened, from the ForgotPassword mockup: a round mark
 * with an icon, the title of the page, a text, then its actions, all centered. "Vérifiez votre
 * boîte mail" and "Mot de passe modifié" use it, and the link of an invitation that no longer
 * works.
 */
export function StatusStep({
  icon,
  title,
  description,
  autoFocus = false,
  children,
}: StatusStepProps) {
  const titleRef = useFocusOnMount<HTMLHeadingElement>(autoFocus);

  return (
    <div className={styles.step}>
      {icon !== undefined && (
        <span className={styles.mark}>
          <Icon name={icon} />
        </span>
      )}
      <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
        {title}
      </h1>
      <p className={styles.description}>{description}</p>
      {children}
    </div>
  );
}
