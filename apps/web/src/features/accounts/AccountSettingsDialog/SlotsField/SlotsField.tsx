import { Button, Icon, openNativePicker } from '@fanal/ui';
import { type KeyboardEvent, useId, useState } from 'react';

import { useFocusRequest } from '../../../../hooks/useFocusRequest/useFocusRequest';
import { ACCOUNT_SETTINGS_TEXTS } from '../../constants/texts';
import {
  addSlot,
  canAddSlot,
  formatSlotLabel,
  formatSlotsLimit,
  isSlot,
  normalizeSlots,
  removeSlot,
} from '../../utils/slots';
import * as styles from './SlotsField.css';

/** Key that adds the time typed, instead of sending the whole form. */
const ADD_KEY = 'Enter';

/** Props of {@link SlotsField}. */
export interface SlotsFieldProps {
  /** Slots of the account, `HH:MM`, without the values that are not a time; none by default. */
  slots?: readonly string[];
  /** Called with the slots, sorted, each once, when one is added or removed. */
  onChange?: (slots: string[]) => void;
  /**
   * Whether the slots cannot change, such as while the form is sent.
   *
   * @default false
   */
  disabled?: boolean;
}

/**
 * « Créneaux habituels » of the AccountSettings mockup: the slots of an account as chips, such as
 * « 09 h 30 », each with a button that removes it, then the time of a new slot and « Ajouter un
 * créneau ». The mockup adds times of its own; here the user picks the time, and Enter in the
 * field adds it too. A time already there changes nothing. Once the account has 12 slots, the
 * most that the API keeps, « 12 créneaux au plus. » takes the place of the field, and the focus
 * when the slot added was the twelfth. When a removal takes away the button that held the focus,
 * the time of a new slot takes it.
 */
export function SlotsField({ slots = [], onChange, disabled = false }: SlotsFieldProps) {
  const labelId = useId();
  const hintId = useId();
  const [newSlot, setNewSlot] = useState('');
  const { ref: timeRef, requestFocus } = useFocusRequest<HTMLInputElement>();
  const { ref: limitRef, requestFocus: requestLimitFocus } =
    useFocusRequest<HTMLParagraphElement>();
  const current = normalizeSlots(slots);
  const isAddable = canAddSlot(current);

  /** Adds the time typed; without a complete time, the focus goes to the field. */
  function add() {
    if (!isSlot(newSlot)) {
      timeRef.current?.focus();
      return;
    }
    const next = addSlot({ slots: current, slot: newSlot });
    onChange?.(next);
    setNewSlot('');
    if (!canAddSlot(next)) {
      requestLimitFocus();
    }
  }

  /** Adds the time on Enter, which would otherwise send the whole form. */
  function handleTimeKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === ADD_KEY) {
      event.preventDefault();
      add();
    }
  }

  return (
    <div role="group" aria-labelledby={labelId} aria-describedby={hintId} className={styles.field}>
      <span id={labelId} className={styles.label}>
        {ACCOUNT_SETTINGS_TEXTS.slotsLabel}
      </span>
      <span id={hintId} className={styles.hint}>
        {ACCOUNT_SETTINGS_TEXTS.slotsHint}
      </span>
      {current.length > 0 && (
        <ul className={styles.chips}>
          {current.map((slot) => (
            <li key={slot} className={styles.chip}>
              {formatSlotLabel(slot)}
              <button
                type="button"
                aria-label={`${ACCOUNT_SETTINGS_TEXTS.removeSlot} ${slot}`}
                disabled={disabled}
                className={styles.remove}
                onClick={() => {
                  onChange?.(removeSlot({ slots: current, slot }));
                  requestFocus();
                }}
              >
                <Icon name="close" className={styles.removeIcon} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {isAddable ? (
        <div className={styles.add}>
          <input
            ref={timeRef}
            type="time"
            aria-label={ACCOUNT_SETTINGS_TEXTS.newSlot}
            value={newSlot}
            disabled={disabled}
            className={styles.time}
            onChange={(event) => {
              setNewSlot(event.target.value);
            }}
            onClick={(event) => openNativePicker(event.currentTarget)}
            onKeyDown={handleTimeKeyDown}
          />
          <Button variant="dashed" icon="plus" disabled={disabled} onClick={add}>
            {ACCOUNT_SETTINGS_TEXTS.addSlot}
          </Button>
        </div>
      ) : (
        <p ref={limitRef} tabIndex={-1} className={styles.limit}>
          {formatSlotsLimit()}
        </p>
      )}
    </div>
  );
}
