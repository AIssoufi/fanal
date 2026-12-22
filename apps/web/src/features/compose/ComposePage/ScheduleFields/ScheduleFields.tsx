import { Icon, SegmentedControl } from '@fanal/ui';

import { PlannedDateFields } from '../../../../components/PlannedDateFields/PlannedDateFields';
import type { PlannedDateLayout } from '../../../../components/PlannedDateFields/types';
import { REVIEWED_MODE_OPTIONS } from '../../constants/review';
import { MODE_OPTIONS, SCHEDULE_TEXTS } from '../../constants/texts';
import type { ComposeMode } from '../../store/types';
import { getScheduleSummary } from '../../utils/schedule';
import * as styles from './ScheduleFields.css';

/** Props of {@link ScheduleFields}. */
export interface ScheduleFieldsProps {
  /**
   * Mode chosen.
   *
   * @default 'schedule'
   */
  mode?: ComposeMode;
  /** Called with the mode that the user chooses. */
  onModeChange?: (mode: ComposeMode) => void;
  /** Day of the planned date, `YYYY-MM-DD`; empty by default. */
  date?: string;
  /** Called with the day that the user enters, or an empty one. */
  onDateChange?: (date: string) => void;
  /** Time of the planned date, `HH:MM`; empty by default. */
  time?: string;
  /** Called with the time that the user enters, or an empty one. */
  onTimeChange?: (time: string) => void;
  /**
   * Whether the post repeats each day.
   *
   * @default false
   */
  repeat?: boolean;
  /** Called when the user ticks or unticks the repetition. */
  onRepeatChange?: (repeat: boolean) => void;
  /**
   * IANA time zone of the user, the clock of the date and the time.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /**
   * Number of chosen accounts, which the sentence tells.
   *
   * @default 0
   */
  accountCount?: number;
  /** Id of the "Date" field, which the editor focuses when the planned date is missing. */
  dateId?: string;
  /** What the planned date lacks, such as "Choisissez une date et une heure.", under "Date". */
  dateError?: string;
  /**
   * Whether the section is locked, for a viewer or a post that left the drafts.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Whether the posts of the user go through a review: "Publier maintenant" is then left out,
   * since the API refuses it.
   *
   * @default false
   */
  requiresReview?: boolean;
  /**
   * Usual slots of the chosen accounts, `HH:MM`, sorted: a sentence tells them under the date and
   * the time, and the time field offers them first. None by default.
   */
  slots?: readonly string[];
  /**
   * Layout of the planned date: `inline` in the card of a computer, `stacked` in the panel of a
   * phone.
   *
   * @default 'inline'
   */
  layout?: PlannedDateLayout;
}

/**
 * Fields of "Programmation", from the Main mockup: the three modes, which set the primary button,
 * without "Publier maintenant" for an editor whose posts go through a review; in "Programmer", the
 * date, the time, the time zone of the user, the usual slots of the chosen accounts (MobileCompose
 * mockup), which the time field offers first, and the daily repetition; then the sentence of what
 * the primary button will do. The card of a computer and the panel of a phone hold them.
 */
export function ScheduleFields({
  mode = 'schedule',
  onModeChange,
  date = '',
  onDateChange,
  time = '',
  onTimeChange,
  repeat = false,
  onRepeatChange,
  timeZone,
  accountCount = 0,
  dateId,
  dateError,
  disabled = false,
  requiresReview = false,
  slots,
  layout = 'inline',
}: ScheduleFieldsProps) {
  const isScheduled = mode === 'schedule';

  return (
    <div className={styles.body}>
      <SegmentedControl
        label={SCHEDULE_TEXTS.title}
        options={requiresReview ? REVIEWED_MODE_OPTIONS : MODE_OPTIONS}
        value={mode}
        onChange={onModeChange}
        disabled={disabled}
      />
      {isScheduled && (
        <div className={styles.schedule}>
          <PlannedDateFields
            date={date}
            onDateChange={onDateChange}
            time={time}
            onTimeChange={onTimeChange}
            timeZone={timeZone}
            dateId={dateId}
            dateError={dateError}
            disabled={disabled}
            slots={slots}
            layout={layout}
          />
          <label className={styles.repeat}>
            <input
              type="checkbox"
              checked={repeat}
              disabled={disabled}
              onChange={(event) => onRepeatChange?.(event.target.checked)}
              className={styles.checkbox}
            />
            {SCHEDULE_TEXTS.repeat}
          </label>
        </div>
      )}
      <p className={styles.summary}>
        <Icon name="clock" className={styles.summaryIcon} />
        <span>{getScheduleSummary({ mode, date, time, repeat, accountCount })}</span>
      </p>
    </div>
  );
}
