import { Icon } from '../../../../components/Icon/Icon';
import type { IconName } from '../../../../components/Icon/types';
import { CodeText } from '../CodeText/CodeText';
import { USAGE_TITLES } from '../constants';
import type { ComponentUsage } from '../types';
import * as styles from './UsageAdvice.css';

/** Kind of a box of advice: what to do, or what to avoid. */
type AdviceKind = keyof typeof USAGE_TITLES;

/** Mark in front of each line of a box: a check to do, a cross to avoid. */
const ADVICE_ICONS: Readonly<Record<AdviceKind, IconName>> = { do: 'check', dont: 'close' };

/** Props of {@link UsageAdvice}. */
export interface UsageAdviceProps {
  /** What to do and what to avoid; a box without lines is left out. */
  usage?: ComponentUsage;
}

/**
 * The « Usage » boxes of the page of a component (SbButtonDocs mockup): « À faire » on the accent
 * tint, « À éviter » on the danger tint, side by side, each line after its mark. Renders nothing
 * without advice.
 */
export function UsageAdvice({ usage = {} }: UsageAdviceProps) {
  const boxes = (Object.keys(USAGE_TITLES) as AdviceKind[])
    .map((kind) => ({ kind, lines: usage[kind] ?? [] }))
    .filter(({ lines }) => lines.length > 0);
  if (boxes.length === 0) {
    return null;
  }
  return (
    <div className={styles.boxes}>
      {boxes.map(({ kind, lines }) => (
        <div key={kind} className={styles.box[kind]}>
          <span className={styles.title[kind]}>{USAGE_TITLES[kind]}</span>
          <ul className={styles.lines}>
            {lines.map((line) => (
              <li key={line} className={styles.line}>
                <Icon name={ADVICE_ICONS[kind]} className={styles.mark[kind]} />
                <span>
                  <CodeText text={line} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
