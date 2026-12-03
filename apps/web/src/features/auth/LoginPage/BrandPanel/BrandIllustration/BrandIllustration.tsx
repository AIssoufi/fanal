import * as styles from './BrandIllustration.css';
import {
  CARD_RADIUS,
  ILLUSTRATION_HEIGHT,
  ILLUSTRATION_WIDTH,
  LABEL_RADIUS,
  WAVE_STROKE_WIDTH,
} from './constants';

/**
 * Illustration of the sign-in page, from the Login mockup: the light of the lantern on its card,
 * sending three waves towards the card of a post. Decorative: hidden from assistive technologies.
 */
export function BrandIllustration() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${String(ILLUSTRATION_WIDTH)} ${String(ILLUSTRATION_HEIGHT)}`}
      className={styles.illustration}
      fill="none"
      strokeWidth={WAVE_STROKE_WIDTH}
      strokeLinecap="round"
      focusable="false"
      aria-hidden="true"
    >
      <rect className={styles.accentCard} x="0" y="0" width="150" height="240" rx={CARD_RADIUS} />
      <circle className={styles.light} cx="70" cy="70" r="22" />
      <path className={styles.wave} d="M114 70 A44 44 0 0 1 70 114" />
      <path className={styles.wave} d="M136 70 A66 66 0 0 1 70 136" />
      <path className={styles.wave} d="M158 70 A88 88 0 0 1 70 158" />
      <rect className={styles.postCard} x="166" y="104" width="194" height="136" rx={CARD_RADIUS} />
      <rect className={styles.light} x="166" y="72" width="88" height="16" rx={LABEL_RADIUS} />
    </svg>
  );
}
