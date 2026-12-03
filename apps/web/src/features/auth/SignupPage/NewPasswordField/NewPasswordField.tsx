import { Field, fieldControlClass } from '@fanal/ui';
import { useId, type ComponentPropsWithRef } from 'react';

import type { PasswordCheck } from '../../types';
import { PasswordRules } from '../PasswordRules/PasswordRules';
import { NEW_PASSWORD_LABEL } from './constants';

/** Props of {@link NewPasswordField}: its own, then those of the native input. */
export interface NewPasswordFieldProps extends Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'aria-invalid' | 'aria-describedby'
> {
  /**
   * Visible label, above the input.
   *
   * @default 'Mot de passe'
   */
  label?: string;
  /** Error to correct, under the rules. A blank value means no error. */
  error?: string;
  /** Rules of the password, met or not, listed under the input. */
  checks?: readonly PasswordCheck[];
}

/**
 * Field of a new password, from the Signup mockup: the input, then the checklist of its rules,
 * which describes the input for screen readers, then its error. It takes every prop of the input,
 * so `register()` of React Hook Form spreads on it.
 */
export function NewPasswordField({
  label = NEW_PASSWORD_LABEL,
  error,
  checks = [],
  className,
  ...inputProps
}: NewPasswordFieldProps) {
  const rulesId = useId();
  const hasRules = checks.length > 0;

  return (
    <Field label={label} error={error} className={className}>
      {(controlProps) => {
        const descriptionIds = [hasRules ? rulesId : undefined, controlProps['aria-describedby']];
        const describedBy = descriptionIds.filter((id) => id !== undefined).join(' ');
        return (
          <>
            <input
              {...inputProps}
              {...controlProps}
              aria-describedby={describedBy === '' ? undefined : describedBy}
              type="password"
              autoComplete="new-password"
              className={fieldControlClass}
            />
            <PasswordRules id={rulesId} checks={checks} />
          </>
        );
      }}
    </Field>
  );
}
