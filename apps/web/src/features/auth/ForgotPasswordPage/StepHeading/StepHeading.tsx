import type { ReactNode } from 'react';

import { useFocusOnMount } from '../../../../hooks/useFocusOnMount/useFocusOnMount';
import * as styles from './StepHeading.css';

/** Props of {@link StepHeading}. */
export interface StepHeadingProps {
  /** Title of the step, such as "Mot de passe oublié": the heading of the page. */
  title?: string;
  /** Text under the title. Nothing renders under the title without it. */
  description?: ReactNode;
  /**
   * Whether the title takes the focus when it appears, as when the step replaces another one.
   *
   * @default false
   */
  autoFocus?: boolean;
}

/**
 * Heading of a step of the password reset that holds a form, from the ForgotPassword mockup: the
 * title of the page, then a line of explanation. The title can take the focus when the step
 * appears, so that a screen reader reads the new step.
 */
export function StepHeading({ title, description, autoFocus = false }: StepHeadingProps) {
  const titleRef = useFocusOnMount<HTMLHeadingElement>(autoFocus);
  const hasDescription = description !== undefined && description !== null && description !== '';

  return (
    <div className={styles.heading}>
      <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
        {title}
      </h1>
      {hasDescription && <p className={styles.description}>{description}</p>}
    </div>
  );
}
