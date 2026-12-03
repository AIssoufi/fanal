import { joinClassNames } from '../../utils/classNames';
import * as styles from './SegmentedControl.css';
import type { SegmentedOption } from './types';
import { getUniqueOptions } from './utils';

/** Props of {@link SegmentedControl}. */
export interface SegmentedControlProps<Value extends string> {
  /** Accessible name of the group, when no visible title names it through `aria-labelledby`. */
  label?: string;
  /** Id of the visible title that names the group, such as the title of its card. */
  'aria-labelledby'?: string;
  /** Two to four short options. Unusable or repeated options are left out. */
  options?: readonly SegmentedOption<Value>[];
  /** Value of the selected option. No option is selected when it matches none. */
  value?: Value;
  /** Called with the value of the option the user presses, unless it is already selected. */
  onChange?: (value: Value) => void;
  /**
   * Whether every option is disabled.
   *
   * @default false
   */
  disabled?: boolean;
  /** Class added to the rail, to place it. */
  className?: string;
}

/**
 * Exclusive choice between two to four short options, side by side on a rail, such as the
 * publishing mode. Each option is a toggle button (`aria-pressed`), and only the selected one is
 * pressed. Renders nothing without options.
 */
export function SegmentedControl<Value extends string>({
  label,
  'aria-labelledby': labelledBy,
  options = [],
  value,
  onChange,
  disabled = false,
  className,
}: SegmentedControlProps<Value>) {
  const usableOptions = getUniqueOptions<Value>(options);
  if (usableOptions.length === 0) {
    return null;
  }

  return (
    <div
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
      className={joinClassNames([styles.rail, className])}
    >
      {usableOptions.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            disabled={disabled || option.disabled}
            className={styles.segment}
            onClick={() => {
              if (!isSelected) {
                onChange?.(option.value);
              }
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
