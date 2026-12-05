import { Card, Icon, SegmentedControl, TextField } from '@fanal/ui';
import { useId } from 'react';

import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { formatTimeZoneLabel, fromZonedDateTime } from '../../../../utils/timeZones';
import { REVIEWED_MODE_OPTIONS } from '../../constants/review';
import { MODE_OPTIONS, SCHEDULE_TEXTS } from '../../constants/texts';
import type { ComposeMode } from '../../store/types';
import { getScheduleSummary } from '../../utils/schedule';
import { formatUsualSlots } from '../../utils/slots';
import * as styles from './ScheduleCard.css';

/** Props of {@link ScheduleCard}. */
export interface ScheduleCardProps {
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
}

/** Usual slots of a post without accounts that have some. */
const NO_SLOTS: readonly string[] = [];

/**
 * "Programmation" section of the editor, from the Main mockup: the three modes, which set the
 * primary button, without "Publier maintenant" for an editor whose posts go through a review; in
 * "Programmer", the date, the time, the time zone of the user, the usual slots of the chosen
 * accounts (MobileCompose mockup), which the time field offers first, and the daily repetition;
 * then the sentence of what the primary button will do.
 */
export function ScheduleCard({
  mode = 'schedule',
  onModeChange,
  date = '',
  onDateChange,
  time = '',
  onTimeChange,
  repeat = false,
  onRepeatChange,
  timeZone = DEFAULT_TIME_ZONE,
  accountCount = 0,
  dateId,
  dateError,
  disabled = false,
  requiresReview = false,
  slots = NO_SLOTS,
}: ScheduleCardProps) {
  const slotsId = useId();
  const isScheduled = mode === 'schedule';
  const hasSlots = slots.length > 0;
  // The offset follows the planned date, summer time included; today's without one.
  const offsetDate = fromZonedDateTime({ date, time, timeZone }) ?? new Date();

  return (
    <Card title={SCHEDULE_TEXTS.title}>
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
            <div className={styles.fields}>
              <TextField
                id={dateId}
                type="date"
                label={SCHEDULE_TEXTS.date}
                value={date}
                error={dateError}
                disabled={disabled}
                onChange={(event) => onDateChange?.(event.target.value)}
              />
              <TextField
                type="time"
                label={SCHEDULE_TEXTS.time}
                value={time}
                disabled={disabled}
                list={hasSlots ? slotsId : undefined}
                onChange={(event) => onTimeChange?.(event.target.value)}
              />
              <TextField
                label={SCHEDULE_TEXTS.timeZone}
                value={formatTimeZoneLabel({ timeZone, date: offsetDate })}
                readOnly
              />
            </div>
            {hasSlots && (
              <>
                <p className={styles.slots}>{formatUsualSlots(slots)}</p>
                <datalist id={slotsId}>
                  {slots.map((slot) => (
                    <option key={slot} value={slot} />
                  ))}
                </datalist>
              </>
            )}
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
    </Card>
  );
}
