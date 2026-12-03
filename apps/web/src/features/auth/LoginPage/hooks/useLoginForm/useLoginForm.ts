import { zodResolver } from '@hookform/resolvers/zod';
import type { BaseSyntheticEvent } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';

import { logIn } from '../../../../../api/auth';
import { sessionStore } from '../../../../../api/session/store';
import { LOGIN_DEFAULT_VALUES } from '../../../constants/forms';
import { useSubmitErrors } from '../../../hooks/useSubmitErrors/useSubmitErrors';
import { loginSchema } from '../../../schemas';
import type { LoginFormValues } from '../../../types';
import { getLoginErrors } from '../../../utils/errors';

/** Parameters of {@link useLoginForm}. */
export interface UseLoginFormParams {
  /** Called once the session is open, to leave the page. */
  onSignedIn?: () => unknown;
}

/** What {@link useLoginForm} gives to the sign-in page. */
export interface LoginForm {
  /** Form of React Hook Form, whose fields the page registers. */
  form: UseFormReturn<LoginFormValues, unknown, z.output<typeof loginSchema>>;
  /** Error of the whole form, such as a wrong password, or `undefined`. */
  formError: string | undefined;
  /** Handler of the submit event of the form. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/**
 * State and sending of the sign-in form: it checks the fields with the rules of the API, then
 * signs in, keeps the session in memory and calls `onSignedIn`. The errors of the API land on
 * their field, or under the button.
 *
 * @param params What to do once signed in.
 * @returns The form, its error and its submit handler.
 */
export function useLoginForm({ onSignedIn }: UseLoginFormParams = {}): LoginForm {
  const form = useForm<LoginFormValues, unknown, z.output<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: LOGIN_DEFAULT_VALUES,
  });
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });

  const submit = form.handleSubmit(async (body) => {
    clearFormError();
    try {
      const response = await logIn(body);
      sessionStore.getState().openSession({ response });
    } catch (error) {
      showErrors(getLoginErrors(error));
      return;
    }
    await onSignedIn?.();
  });

  return { form, formError, submit };
}
