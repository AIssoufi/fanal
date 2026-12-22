import { Button, Dialog } from '@fanal/ui';
import { useId, useState } from 'react';

import { PHONE_SCHEDULE_TEXTS, SCHEDULE_TEXTS } from '../../constants/texts';
import { getPhoneScheduleLabel } from '../../utils/phoneSchedule';
import { FieldError } from '../FieldError/FieldError';
import { ScheduleFields, type ScheduleFieldsProps } from '../ScheduleFields/ScheduleFields';
import * as styles from './PhoneSchedule.css';

/**
 * Props of {@link PhoneSchedule}: those of the fields of its panel, whose layout it sets, and the id
 * of its button.
 */
export interface PhoneScheduleProps extends Omit<ScheduleFieldsProps, 'dateId' | 'layout'> {
  /** Id of the button, which the editor focuses when the planned date is missing. */
  buttonId?: string;
}

/**
 * "Programmation" of the editor on a phone, from the MobileCompose mockup: a button that tells the
 * planned date, « Jeudi 10 déc. à 09 h 30 », or the mode chosen, and opens the « Quand publier ? »
 * panel at the bottom of the screen, with the fields of "Programmation" and « Valider
 * l’horaire », which closes it. The date and the time sit side by side there, and the time zone
 * comes under the usual slots. What the date lacks shows under the button, and in the panel.
 */
export function PhoneSchedule({ buttonId, ...fields }: PhoneScheduleProps) {
  const [isOpen, setIsOpen] = useState(false);
  const errorId = useId();
  const { mode = 'schedule', date = '', time = '', dateError } = fields;
  const hasError = dateError !== undefined && dateError.trim() !== '';

  /** Closes the panel; the fields already wrote each change in the draft. */
  function close() {
    setIsOpen(false);
  }

  return (
    <div className={styles.schedule}>
      <button
        id={buttonId}
        type="button"
        aria-haspopup="dialog"
        aria-describedby={hasError ? errorId : undefined}
        className={hasError ? styles.buttonInvalid : styles.button}
        onClick={() => {
          setIsOpen(true);
        }}
      >
        <span className={styles.label}>{SCHEDULE_TEXTS.title}</span>{' '}
        <span className={styles.value}>{getPhoneScheduleLabel({ mode, date, time })}</span>
      </button>
      <FieldError id={errorId} message={dateError} />
      <Dialog
        open={isOpen}
        onClose={close}
        title={PHONE_SCHEDULE_TEXTS.title}
        className={styles.sheet}
        actions={
          <Button variant="primary" onClick={close} className={styles.confirm}>
            {PHONE_SCHEDULE_TEXTS.confirm}
          </Button>
        }
      >
        <ScheduleFields {...fields} layout="stacked" />
      </Dialog>
    </div>
  );
}
