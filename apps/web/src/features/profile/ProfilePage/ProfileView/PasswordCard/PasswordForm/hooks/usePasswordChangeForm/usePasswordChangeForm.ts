import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type BaseSyntheticEvent, useEffect } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { PROFILE_QUERY_KEY } from '../../../../../../../../api/constants';
import { changePassword } from '../../../../../../../../api/profile';
import { sessionStore } from '../../../../../../../../api/session/store';
import { useSubmitErrors } from '../../../../../../../auth/hooks/useSubmitErrors/useSubmitErrors';
import { PASSWORD_CHANGE_DEFAULT_VALUES } from '../../../../../../constants/forms';
import {
  passwordChangeSchema,
  passwordChoiceSchema,
  type PasswordChangeFormOutput,
} from '../../../../../../schemas';
import type { PasswordChangeFormValues } from '../../../../../../types';
import { getPasswordChangeErrors } from '../../../../../../utils/errors';
import { toPasswordChangeRequest } from '../../../../../../utils/forms';

/** Parameters of {@link usePasswordChangeForm}. */
export interface UsePasswordChangeFormParams {
  /** Called once the API changed the password, to close the form. */
  onChanged?: () => unknown;
  /**
   * Whether the account has a password, which the form asks first. `false` for an account created
   * with Google, which chooses its first password without it.
   *
   * @default true
   */
  needsCurrentPassword?: boolean;
}

/** What {@link usePasswordChangeForm} gives to the form of a new password. */
export interface PasswordChangeForm {
  /** Form of React Hook Form, whose fields the form registers. */
  form: UseFormReturn<PasswordChangeFormValues, unknown, PasswordChangeFormOutput>;
  /** Error of the whole form, such as the wait after too many attempts, or `undefined`. */
  formError: string | undefined;
  /** Handler of the submit event of the form. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/**
 * State and sending of the form of a new password of the profile, which takes the focus on its
 * first field once it shows: the current password, or the new one for an account that chooses its
 * first password. The values are checked with the rules of the API, then sent; once the API
 * changed the password, and closed the other sessions of the user, the profile is read again for
 * its new date, the session knows that the user has a password, and `onChanged` runs. The errors
 * of the API land on their field, such as a wrong current password, or under the buttons. An
 * account that chose a password meanwhile, in another tab, gets its profile read again instead,
 * so that the card asks for the current password.
 *
 * @param params What to do once the password changed, and whether the account has a password.
 * @returns The form, its error and its submit handler.
 */
export function usePasswordChangeForm({
  onChanged,
  needsCurrentPassword = true,
}: UsePasswordChangeFormParams = {}): PasswordChangeForm {
  const queryClient = useQueryClient();
  const form = useForm<PasswordChangeFormValues, unknown, PasswordChangeFormOutput>({
    resolver: needsCurrentPassword
      ? zodResolver(passwordChangeSchema)
      : zodResolver(passwordChoiceSchema),
    defaultValues: PASSWORD_CHANGE_DEFAULT_VALUES,
  });
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });
  const { mutateAsync } = useMutation({ mutationFn: changePassword });
  const firstField = needsCurrentPassword ? 'currentPassword' : 'newPassword';

  useEffect(() => {
    form.setFocus(firstField);
  }, [form, firstField]);

  /** Reads the profile again, for its new date or whether the account has a password now. */
  function readProfileAgain() {
    void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
  }

  const submit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      await mutateAsync(toPasswordChangeRequest(values));
    } catch (error) {
      const errors = getPasswordChangeErrors(error);
      const isPasswordChosenMeanwhile =
        !needsCurrentPassword && errors.some(({ field }) => field === 'currentPassword');
      if (isPasswordChosenMeanwhile) {
        readProfileAgain();
        return;
      }
      showErrors(errors);
      return;
    }
    form.reset(PASSWORD_CHANGE_DEFAULT_VALUES);
    readProfileAgain();
    sessionStore.getState().updateUser({ hasPassword: true });
    await onChanged?.();
  });

  return { form, formError, submit };
}
