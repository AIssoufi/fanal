import { Field, fieldControlClass, IconButton } from '@fanal/ui';
import { useState, type ComponentPropsWithRef, type ReactNode } from 'react';

import {
  EYE_ICON_GRID_PX,
  EYE_ICON_STROKE_WIDTH,
  EYE_OUTLINE_PATH,
  HIDE_PASSWORD_LABEL,
  PASSWORD_LABEL,
  SHOW_PASSWORD_LABEL,
} from './constants';
import * as styles from './PasswordInput.css';

/** Props of {@link PasswordInput}: its own, then those of the native input. */
export interface PasswordInputProps extends Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'aria-invalid' | 'aria-describedby'
> {
  /**
   * Visible label, above the input.
   *
   * @default 'Mot de passe'
   */
  label?: string;
  /** Error to correct, under the input. A blank value means no error. */
  error?: string;
  /** Action at the end of the label row, such as the link "Mot de passe oublié ?". */
  labelAction?: ReactNode;
}

/**
 * Password field of the Login mockup: the input, and a button with an eye inside it that shows
 * or hides the password. The button tells its action in its name and its state with
 * `aria-pressed`, as the mockup does. It takes every prop of the input, so `register()` of React
 * Hook Form spreads on it.
 */
export function PasswordInput({
  label = PASSWORD_LABEL,
  error,
  labelAction,
  className,
  ...inputProps
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className={styles.field}>
      {labelAction !== undefined && <div className={styles.labelAction}>{labelAction}</div>}
      <Field label={label} error={error} className={className}>
        {(controlProps) => (
          <div className={styles.control}>
            <input
              {...inputProps}
              {...controlProps}
              type={isVisible ? 'text' : 'password'}
              className={`${fieldControlClass} ${styles.input}`}
            />
            <IconButton
              label={isVisible ? HIDE_PASSWORD_LABEL : SHOW_PASSWORD_LABEL}
              aria-pressed={isVisible}
              className={styles.toggle}
              onClick={() => {
                setIsVisible((wasVisible) => !wasVisible);
              }}
            >
              <svg
                aria-hidden="true"
                focusable="false"
                className={styles.eye}
                viewBox={`0 0 ${String(EYE_ICON_GRID_PX)} ${String(EYE_ICON_GRID_PX)}`}
                fill="none"
                stroke="currentColor"
                strokeWidth={EYE_ICON_STROKE_WIDTH}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={EYE_OUTLINE_PATH} />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </IconButton>
          </div>
        )}
      </Field>
    </div>
  );
}
