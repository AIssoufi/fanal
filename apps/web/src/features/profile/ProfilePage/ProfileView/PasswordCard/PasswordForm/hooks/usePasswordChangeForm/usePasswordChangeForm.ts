import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type BaseSyntheticEvent, useEffect } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { PROFILE_QUERY_KEY } from '../../../../../../../../api/constants';
import { changePassword } from '../../../../../../../../api/profile';
import { useSubmitErrors } from '../../../../../../../auth/hooks/useSubmitErrors/useSubmitErrors';
import { PASSWORD_CHANGE_DEFAULT_VALUES } from '../../../../../../constants/forms';
import { passwordChangeSchema, type PasswordChangeFormOutput } from '../../../../../../schemas';
import type { PasswordChangeFormValues } from '../../../../../../types';
import { getPasswordChangeErrors } from '../../../../../../utils/errors';
import { toPasswordChangeRequest } from '../../../../../../utils/forms';

/** Parameters of {@link usePasswordChangeForm}. */
export interface UsePasswordChangeFormParams {
  /** Called once the API changed the password, to close the form. */
  onChanged?: () => unknown;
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
 * current password once it shows. The values are checked with the rules of the API, then sent;
 * once the API changed the password, and closed the other sessions of the user, the profile is
 * read again for its new date, and `onChanged` runs. The errors of the API land on their field,
 * such as a wrong current password, or under the buttons.
 *
 * @param params What to do once the password changed.
 * @returns The form, its error and its submit handler.
 */
export function usePasswordChangeForm({
  onChanged,
}: UsePasswordChangeFormParams = {}): PasswordChangeForm {
  const queryClient = useQueryClient();
  const form = useForm<PasswordChangeFormValues, unknown, PasswordChangeFormOutput>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: PASSWORD_CHANGE_DEFAULT_VALUES,
  });
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });
  const { mutateAsync } = useMutation({ mutationFn: changePassword });

  useEffect(() => {
    form.setFocus('currentPassword');
  }, [form]);

  const submit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      await mutateAsync(toPasswordChangeRequest(values));
    } catch (error) {
      showErrors(getPasswordChangeErrors(error));
      return;
    }
    form.reset(PASSWORD_CHANGE_DEFAULT_VALUES);
    void queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
    await onChanged?.();
  });

  return { form, formError, submit };
}
