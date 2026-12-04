import { zodResolver } from '@hookform/resolvers/zod';
import type { BaseSyntheticEvent } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { requestPasswordReset } from '../../../../../../api/auth';
import { RESET_REQUEST_DEFAULT_VALUES } from '../../../../constants/forms';
import { useSubmitErrors } from '../../../../hooks/useSubmitErrors/useSubmitErrors';
import { resetRequestSchema, type ResetRequestFormOutput } from '../../../../schemas';
import type { ResetRequestFormValues } from '../../../../types';
import { getResetRequestErrors } from '../../../../utils/resetErrors';

/** Parameters of {@link useResetRequestForm}. */
export interface UseResetRequestFormParams {
  /** Called with the address sent, without its blanks, once the API took the request. */
  onSent?: (email: string) => unknown;
}

/** What {@link useResetRequestForm} gives to the request step. */
export interface ResetRequestForm {
  /** Form of React Hook Form, whose field the step registers. */
  form: UseFormReturn<ResetRequestFormValues, unknown, ResetRequestFormOutput>;
  /** Error of the whole form, such as too many requests, or `undefined`. */
  formError: string | undefined;
  /** Handler of the submit event of the form. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/**
 * State and sending of the request for a password reset link: it checks the address with the
 * rules of the sign-in, asks the API for a link, then calls `onSent`. The API answers the same
 * whether the address has an account or not. Its errors land on the field, or under the button.
 *
 * @param params What to do once the request is taken.
 * @returns The form, its error and its submit handler.
 */
export function useResetRequestForm({ onSent }: UseResetRequestFormParams = {}): ResetRequestForm {
  const form = useForm<ResetRequestFormValues, unknown, ResetRequestFormOutput>({
    resolver: zodResolver(resetRequestSchema),
    defaultValues: RESET_REQUEST_DEFAULT_VALUES,
  });
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });

  const submit = form.handleSubmit(async ({ email }) => {
    clearFormError();
    try {
      await requestPasswordReset({ email });
    } catch (error) {
      showErrors(getResetRequestErrors(error));
      return;
    }
    await onSent?.(email);
  });

  return { form, formError, submit };
}
