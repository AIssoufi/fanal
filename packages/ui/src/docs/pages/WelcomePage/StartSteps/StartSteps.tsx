import type { StartStep } from '../constants';
import * as styles from './StartSteps.css';

/** Props of {@link StartSteps}. */
export interface StartStepsProps {
  /** Steps, in their order; nothing renders without them. */
  steps?: readonly StartStep[];
}

/**
 * The numbered steps of « Commencer » on the Accueil page (SbWelcome mockup): a title, what the
 * step does and its code.
 */
export function StartSteps({ steps = [] }: StartStepsProps) {
  if (steps.length === 0) {
    return null;
  }
  return (
    <ol className={styles.steps}>
      {steps.map((step, index) => (
        <li key={step.title} className={styles.step}>
          <span className={styles.heading}>
            <span className={styles.number} aria-hidden="true">
              {index + 1}
            </span>
            <span className={styles.title}>{step.title}</span>
          </span>
          <p className={styles.text}>{step.text}</p>
          <pre className={styles.code}>
            <code>{step.code}</code>
          </pre>
        </li>
      ))}
    </ol>
  );
}
