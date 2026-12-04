import { zodResolver } from '@hookform/resolvers/zod';
import type { BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

import { signUp } from '../../../../../api/auth';
import { sessionStore } from '../../../../../api/session/store';
import { SIGNUP_DEFAULT_VALUES } from '../../../constants/forms';
import { useSubmitErrors } from '../../../hooks/useSubmitErrors/useSubmitErrors';
import { signupSchema, type SignupFormOutput } from '../../../schemas';
import type { PasswordCheck, SignupFormValues } from '../../../types';
import { getSignupErrors } from '../../../utils/errors';
import { getSignupBlocker, toSignUpRequest } from '../../../utils/forms';
import { getPasswordChecks } from '../../../utils/rules';

/** Parameters of {@link useSignupForm}. */
export interface UseSignupFormParams {
  /** Called once the account is created and its session open, to leave the page. */
  onSignedUp?: () => unknown;
}

/** What {@link useSignupForm} gives to the sign-up page. */
export interface SignupForm {
  /** Form of React Hook Form, whose fields the page registers. */
  form: UseFormReturn<SignupFormValues, unknown, SignupFormOutput>;
  /** What keeps the form from being sent, as the mockup tells it, or `undefined` when ready. */
  blocker: string | undefined;
  /** Rules of the password, met or not, for the checklist under the field. */
  passwordChecks: PasswordCheck[];
  /** Error of the whole form, such as a lost network, or `undefined`. */
  formError: string | undefined;
  /** Handler of the submit event of the form. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/**
 * State and sending of the sign-up form. As the Signup mockup, the button waits until every
 * rule is met and tells what is missing, and the password rules tick as the user types. Once sent,
 * the account and its session open, then `onSignedUp` runs. The errors of the API land on their
 * field, such as a taken address, or under the button.
 *
 * @param params What to do once signed up.
 * @returns The form, its state and its submit handler.
 */
export function useSignupForm({ onSignedUp }: UseSignupFormParams = {}): SignupForm {
  const form = useForm<SignupFormValues, unknown, SignupFormOutput>({
    resolver: zodResolver(signupSchema),
    defaultValues: SIGNUP_DEFAULT_VALUES,
  });
  const typedValues = useWatch({ control: form.control });
  const values: SignupFormValues = { ...SIGNUP_DEFAULT_VALUES, ...typedValues };
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });

  const submit = form.handleSubmit(async (formValues) => {
    clearFormError();
    try {
      const response = await signUp(toSignUpRequest(formValues));
      // A sign-up opens a session that ends with the browser (docs/authentication.md).
      sessionStore.getState().openSession({ response, remember: false });
    } catch (error) {
      showErrors(getSignupErrors(error));
      return;
    }
    await onSignedUp?.();
  });

  return {
    form,
    blocker: getSignupBlocker(values),
    passwordChecks: getPasswordChecks(values.password),
    formError,
    submit,
  };
}
