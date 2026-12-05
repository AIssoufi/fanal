import {
  belowDesktopOnly,
  desktopOnly,
  hiddenOnPhone,
  phoneOnly,
  visuallyHiddenBelowDesktop,
  visuallyHiddenOnPhone,
} from '../../styles/visibility.css';
import type { ResponsiveTextBreakpoint } from './types';

/** Props of {@link ResponsiveText}. */
export interface ResponsiveTextProps {
  /** Text of the wide screens, such as « Programmées en décembre ». */
  wide?: string;
  /** Text of the narrow screens, such as « Programmées »; the wide text everywhere when missing. */
  compact?: string;
  /**
   * Narrowest screen that shows the wide text.
   *
   * @default 'desktop'
   */
  from?: ResponsiveTextBreakpoint;
}

/** Classes of the two texts, by breakpoint. */
interface BreakpointClassNames {
  /** Shows the wide text on the wide screens only. */
  wideOnly: string;
  /** Takes the wide text out of sight on the narrow screens, for screen readers only. */
  wideRead: string;
  /** Shows the compact text on the narrow screens only. */
  compactOnly: string;
}

/** Classes of the two texts, by breakpoint. */
const CLASS_NAMES: Record<ResponsiveTextBreakpoint, BreakpointClassNames> = {
  tablet: { wideOnly: hiddenOnPhone, wideRead: visuallyHiddenOnPhone, compactOnly: phoneOnly },
  desktop: {
    wideOnly: desktopOnly,
    wideRead: visuallyHiddenBelowDesktop,
    compactOnly: belowDesktopOnly,
  },
};

/**
 * A text that a mockup writes shorter on narrow screens, such as a figure of the dashboard,
 * « Programmées en décembre » on a desktop and « Programmées » on a tablet. Screen readers read the
 * wide text on every screen, which holds the compact one: on a narrow screen, it is only out of
 * sight, and the compact text, shown in its place, is hidden from them. Renders the wide text
 * alone when both are the same or the compact one is missing, and the other one alone when one
 * is empty.
 */
export function ResponsiveText({ wide = '', compact, from = 'desktop' }: ResponsiveTextProps) {
  const isSame = compact === undefined || compact === wide;
  if (isSame) {
    return <>{wide}</>;
  }
  const isKnownBreakpoint = Object.hasOwn(CLASS_NAMES, from);
  const classNames = isKnownBreakpoint ? CLASS_NAMES[from] : CLASS_NAMES.desktop;
  if (wide === '') {
    return <span className={classNames.compactOnly}>{compact}</span>;
  }
  if (compact === '') {
    return <span className={classNames.wideOnly}>{wide}</span>;
  }
  return (
    <>
      <span className={classNames.wideRead}>{wide}</span>
      <span aria-hidden="true" className={classNames.compactOnly}>
        {compact}
      </span>
    </>
  );
}
