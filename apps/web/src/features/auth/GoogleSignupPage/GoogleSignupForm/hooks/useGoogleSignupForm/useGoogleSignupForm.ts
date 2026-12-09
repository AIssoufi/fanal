import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, type BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

import { signUpWithGoogle } from '../../../../../../api/auth';
import { GOOGLE_SIGN_UP_QUERY_KEY } from '../../../../../../api/constants';
import { sessionStore } from '../../../../../../api/session/store';
import { GOOGLE_SIGNUP_DEFAULT_VALUES } from '../../../../constants/forms';
import { useSubmitErrors } from '../../../../hooks/useSubmitErrors/useSubmitErrors';
import { googleSignupSchemaOf, type GoogleSignupFormOutput } from '../../../../schemas';
import type { GoogleSignupFormValues } from '../../../../types';
import { getGoogleSignupEnd, getGoogleSignupErrors } from '../../../../utils/errors';
import { getGoogleSignupBlocker, toGoogleSignUpRequest } from '../../../../utils/forms';

/** Parameters of {@link useGoogleSignupForm}. */
export interface UseGoogleSignupFormParams {
  /** Whether the form asks for the name of the user, which Google did not give. */
  asksName?: boolean;
  /** Called once the account is created and its session open, to leave the page. */
  onSignedUp?: () => unknown;
}

/** What {@link useGoogleSignupForm} gives to the step of the sign-up with Google. */
export interface GoogleSignupForm {
  /** Form of React Hook Form, whose fields the step registers. */
  form: UseFormReturn<GoogleSignupFormValues, unknown, GoogleSignupFormOutput>;
  /** What keeps the form from being sent, as the line under the button, or `undefined`. */
  blocker: string | undefined;
  /** Error of the whole form that keeps it, such as a lost network or a 429, or `undefined`. */
  formError: string | undefined;
  /**
   * Why the step can go no further, once the API answered that the sign-up expired or that an
   * account took the address: the step then hides its form. `undefined` otherwise.
   */
  endError: string | undefined;
  /** Handler of the submit event of the form. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/**
 * State and sending of the form of the step of the sign-up with Google. As Signup, the button
 * waits until every rule is met and tells what is missing. Once sent, the account and its session
 * open, the address of Google leaves the cache, then `onSignedUp` runs. The refusals of a field
 * land on their field, a lost network or a 429 stays above the form, and an expired sign-up or a
 * taken address end the step.
 *
 * @param params Whether the form asks for the name, and what to do once signed up.
 * @returns The form, its state and its submit handler.
 */
export function useGoogleSignupForm({
  asksName = false,
  onSignedUp,
}: UseGoogleSignupFormParams = {}): GoogleSignupForm {
  const queryClient = useQueryClient();
  const schema = useMemo(() => googleSignupSchemaOf({ asksName }), [asksName]);
  const form = useForm<GoogleSignupFormValues, unknown, GoogleSignupFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: GOOGLE_SIGNUP_DEFAULT_VALUES,
  });
  const typedValues = useWatch({ control: form.control });
  const values: GoogleSignupFormValues = { ...GOOGLE_SIGNUP_DEFAULT_VALUES, ...typedValues };
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });
  const [endError, setEndError] = useState<string>();

  const submit = form.handleSubmit(async (formValues) => {
    clearFormError();
    try {
      const response = await signUpWithGoogle(
        toGoogleSignUpRequest({ values: formValues, asksName }),
      );
      // The tab does not know the choice to stay signed in, made before Google: as after a reload.
      sessionStore.getState().openSession({ response, remember: false });
    } catch (error) {
      const end = getGoogleSignupEnd(error);
      if (end === undefined) {
        showErrors(getGoogleSignupErrors(error));
      } else {
        setEndError(end);
      }
      return;
    }
    queryClient.removeQueries({ queryKey: GOOGLE_SIGN_UP_QUERY_KEY });
    await onSignedUp?.();
  });

  return {
    form,
    blocker: getGoogleSignupBlocker({ values, asksName }),
    formError,
    endError,
    submit,
  };
}
