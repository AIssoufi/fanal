import { Field, fieldControlClass } from '@fanal/ui';
import type { ComponentPropsWithRef } from 'react';

import { PROFILE_TEXTS } from '../../../../constants/texts';
import type { TimeZoneOption } from '../../../../types';
import * as styles from './TimeZoneField.css';

/** Props of {@link TimeZoneField}: its own, then those of the native menu. */
export interface TimeZoneFieldProps extends Omit<
  ComponentPropsWithRef<'select'>,
  'aria-invalid' | 'aria-describedby' | 'children'
> {
  /**
   * Visible label, above the menu.
   *
   * @default 'Fuseau horaire'
   */
  label?: string;
  /** Error to correct, under the menu. A blank value means no error. */
  error?: string;
  /** Time zones to choose from, such as "Europe/Paris (UTC+1)". An empty menu without them. */
  options?: readonly TimeZoneOption[];
}

/**
 * "Fuseau horaire" menu of the Profile mockup: a native menu in the frame of a field, so that the
 * keyboard and the screen readers of each system handle it. It takes every prop of the menu, so
 * `register()` of React Hook Form spreads on it.
 */
export function TimeZoneField({
  label = PROFILE_TEXTS.timeZoneLabel,
  error,
  options = [],
  className,
  ...selectProps
}: TimeZoneFieldProps) {
  return (
    <Field label={label} error={error} className={className}>
      {(controlProps) => (
        <select
          {...selectProps}
          {...controlProps}
          className={`${fieldControlClass} ${styles.select}`}
        >
          {options.map(({ value, label: optionLabel }) => (
            <option key={value} value={value}>
              {optionLabel}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
