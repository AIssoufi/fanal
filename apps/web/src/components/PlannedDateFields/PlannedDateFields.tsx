import { TextField } from '@fanal/ui';
import { type Ref, useId } from 'react';

import { DEFAULT_TIME_ZONE } from '../../constants/locale';
import { SCHEDULE_TEXTS } from '../../features/compose/constants/texts';
import { formatUsualSlots } from '../../features/compose/utils/slots';
import { formatTimeZoneLabel, fromZonedDateTime } from '../../utils/timeZones';
import * as styles from './PlannedDateFields.css';
import type { PlannedDateLayout } from './types';

/** Props of {@link PlannedDateFields}. */
export interface PlannedDateFieldsProps {
  /** Day of the planned date, `YYYY-MM-DD`; empty by default. */
  date?: string;
  /** Called with the day that the user enters, or an empty one. */
  onDateChange?: (date: string) => void;
  /** Time of the planned date, `HH:MM`; empty by default. */
  time?: string;
  /** Called with the time that the user enters, or an empty one. */
  onTimeChange?: (time: string) => void;
  /**
   * IANA time zone of the user, the clock of the date and the time.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /** Id of the "Date" field, for a page that focuses it by its id. */
  dateId?: string;
  /** Ref of the "Date" field, for a dialog that focuses it. */
  dateRef?: Ref<HTMLInputElement>;
  /** Ref of the "Heure" field. */
  timeRef?: Ref<HTMLInputElement>;
  /** What the planned date lacks, under "Date". */
  dateError?: string;
  /** What is wrong with the time, under "Heure". */
  timeError?: string;
  /**
   * Whether the fields are locked.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Usual slots of the accounts, `HH:MM`, sorted: a sentence tells them, and the time field offers
   * them first. None by default.
   */
  slots?: readonly string[];
  /**
   * Layout of the fields.
   *
   * @default 'inline'
   */
  layout?: PlannedDateLayout;
}

/** Usual slots of a post without accounts that have some. */
const NO_SLOTS: readonly string[] = [];

/**
 * Planned date of a post, from « Programmer » of the Main mockup: the date, the time, the time zone
 * of the user, and the usual slots of the accounts, which the time field offers first. The editor
 * and « Déplacer la publication » share them.
 */
export function PlannedDateFields({
  date = '',
  onDateChange,
  time = '',
  onTimeChange,
  timeZone = DEFAULT_TIME_ZONE,
  dateId,
  dateRef,
  timeRef,
  dateError,
  timeError,
  disabled = false,
  slots = NO_SLOTS,
  layout = 'inline',
}: PlannedDateFieldsProps) {
  const slotsId = useId();
  const hasSlots = slots.length > 0;
  const isStacked = layout === 'stacked';
  // The offset follows the planned date, summer time included; today's without one.
  const offsetDate = fromZonedDateTime({ date, time, timeZone }) ?? new Date();
  const timeZoneField = (
    <TextField
      label={SCHEDULE_TEXTS.timeZone}
      value={formatTimeZoneLabel({ timeZone, date: offsetDate })}
      readOnly
    />
  );

  return (
    <div className={styles.planned}>
      <div className={styles.fieldsRecipe({ layout: isStacked ? 'stacked' : 'inline' })}>
        <TextField
          ref={dateRef}
          id={dateId}
          type="date"
          label={SCHEDULE_TEXTS.date}
          value={date}
          error={dateError}
          disabled={disabled}
          onChange={(event) => onDateChange?.(event.target.value)}
        />
        <TextField
          ref={timeRef}
          type="time"
          label={SCHEDULE_TEXTS.time}
          value={time}
          error={timeError}
          disabled={disabled}
          list={hasSlots ? slotsId : undefined}
          onChange={(event) => onTimeChange?.(event.target.value)}
        />
        {!isStacked && timeZoneField}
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
      {isStacked && timeZoneField}
    </div>
  );
}
