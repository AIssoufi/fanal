import { useCallback, useState } from 'react';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { SERVER_ERROR_TYPE } from '../../constants/forms';
import type { FormError } from '../../types';

/** Parameters of {@link useSubmitErrors}. */
export interface UseSubmitErrorsParams<Values extends FieldValues> {
  /** `setError` of the form, which marks a field. */
  setError: UseFormSetError<Values>;
}

/** What {@link useSubmitErrors} gives. */
export interface SubmitErrors<Values extends FieldValues> {
  /** Error of the whole form, shown under its button, or `undefined`. */
  formError: string | undefined;
  /** Forgets the error of the whole form, before a new sending. */
  clearFormError: () => void;
  /**
   * Shows the errors of a sending: each error of a field on its field, of the `server` type, the
   * first one focused; the error of the whole form under the button.
   */
  showErrors: (errors: readonly FormError<Path<Values>>[]) => void;
}

/**
 * Shows the errors that the API answered to a form: on their field, as React Hook Form errors of
 * the `server` type, which the next check of the field clears, or for the whole form.
 *
 * @param params The `setError` of the form.
 * @returns The error of the whole form and how to show or clear the errors.
 */
export function useSubmitErrors<Values extends FieldValues>({
  setError,
}: UseSubmitErrorsParams<Values>): SubmitErrors<Values> {
  const [formError, setFormError] = useState<string>();

  const clearFormError = useCallback(() => {
    setFormError(undefined);
  }, []);

  const showErrors = useCallback(
    (errors: readonly FormError<Path<Values>>[]) => {
      const fieldErrors = errors.filter((error) => error.field !== undefined);
      fieldErrors.forEach(({ field, message }, index) => {
        if (field !== undefined) {
          setError(field, { type: SERVER_ERROR_TYPE, message }, { shouldFocus: index === 0 });
        }
      });
      setFormError(errors.find((error) => error.field === undefined)?.message);
    },
    [setError],
  );

  return { formError, clearFormError, showErrors };
}
