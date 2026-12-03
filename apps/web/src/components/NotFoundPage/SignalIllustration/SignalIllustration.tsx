import { ILLUSTRATION_SIZE_PX, WAVE_STROKE_WIDTH } from './constants';
import * as styles from './SignalIllustration.css';

/**
 * Light of the lantern sending two waves that fade before reaching anything, next to the "404"
 * of the not-found page. Decorative: hidden from assistive technologies.
 */
export function SignalIllustration() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${String(ILLUSTRATION_SIZE_PX)} ${String(ILLUSTRATION_SIZE_PX)}`}
      width={ILLUSTRATION_SIZE_PX}
      height={ILLUSTRATION_SIZE_PX}
      fill="none"
      strokeWidth={WAVE_STROKE_WIDTH}
      strokeLinecap="round"
      focusable="false"
      aria-hidden="true"
    >
      <circle className={styles.light} cx="20" cy="36" r="12" />
      <path className={styles.innerWave} d="M44 36A24 24 0 0 0 20 12" />
      <path className={styles.outerWave} d="M58 36A38 38 0 0 0 20 -2" />
    </svg>
  );
}
