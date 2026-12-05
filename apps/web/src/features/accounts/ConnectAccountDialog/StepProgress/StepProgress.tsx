import * as styles from './StepProgress.css';

/** Props of {@link StepProgress}. */
export interface StepProgressProps {
  /**
   * Steps reached, the current one included: all of them once done. A value outside the steps is
   * brought within them.
   *
   * @default 0
   */
  reached?: number;
  /**
   * How many steps there are.
   *
   * @default 1
   */
  total?: number;
}

/**
 * Bars of the progress of the ConnectAccount dialog, one per step, those reached in the accent.
 * Decorative: the line above the title tells the step.
 */
export function StepProgress({ reached = 0, total = 1 }: StepProgressProps) {
  const count = Number.isInteger(total) && total > 0 ? total : 1;
  return (
    <div className={styles.progress} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className={styles.bar[index < reached ? 'reached' : 'ahead']} />
      ))}
    </div>
  );
}
