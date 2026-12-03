import { LOGO_GRID_SIZE_PX, LOGO_STROKE_WIDTH } from './constants';
import * as styles from './LogoMark.css';
import { getFrameClass, isUnlit, type LogoMarkTone } from './utils';

/** Props of {@link LogoMark}. */
export interface LogoMarkProps {
  /**
   * Background the mark sits on: `default` for pages, where the outline follows the ink of the
   * theme; `nav` for the navigation bar, always dark.
   * @default 'default'
   */
  tone?: LogoMarkTone;
  /**
   * Whether the lantern shines. An unlit lantern, a muted flame outline without rays, tells that
   * Fanal is down, as on the server error page.
   * @default true
   */
  lit?: boolean;
  /**
   * Accessible name. Without it, or when blank, the mark is decorative: it usually sits next to
   * the word Fanal.
   */
  label?: string;
  /** Class that sets the size: 32 px by default, never under 24 px. */
  className?: string;
}

/**
 * The Fanal lantern: an outlined lantern with a signal-colored flame and rays. Pair it with the
 * word Fanal in the wordmark text style. Unlit, it stands for a service that does not answer.
 *
 * @example <LogoMark tone="nav" />
 */
export function LogoMark({ tone = 'default', lit = true, label, className }: LogoMarkProps) {
  const accessibleName = label?.trim();
  const isDecorative = !accessibleName;
  const frameClass = getFrameClass(tone);
  const isLightOut = isUnlit(lit);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${String(LOGO_GRID_SIZE_PX)} ${String(LOGO_GRID_SIZE_PX)}`}
      width={LOGO_GRID_SIZE_PX}
      height={LOGO_GRID_SIZE_PX}
      fill="none"
      strokeWidth={LOGO_STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      className={className}
      role={isDecorative ? undefined : 'img'}
      aria-label={isDecorative ? undefined : accessibleName}
      aria-hidden={isDecorative ? true : undefined}
    >
      <path className={frameClass} d="M11 6h10M13 6V4h6v2" />
      <path className={frameClass} d="M10 6h12l-1 4H11z" />
      <rect
        className={isLightOut ? styles.unlitFlame : styles.flame}
        x="11"
        y="10"
        width="10"
        height="11"
        rx="2"
      />
      <path className={frameClass} d="M10 21h12v3a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z" />
      {!isLightOut && <path className={styles.rays} d="M3 14h4M25 14h4M5 8l3 2M27 8l-3 2" />}
    </svg>
  );
}
