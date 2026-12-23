import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type BaseSyntheticEvent, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

import { updateAccount } from '../../../../api/accounts';
import { ACCOUNTS_QUERY_KEY } from '../../../../api/constants';
import type { AccountListResponse, AccountResponse } from '../../../../api/types';
import { useDemoLockToast } from '../../../../hooks/useDemoLockToast/useDemoLockToast';
import { useSubmitErrors } from '../../../auth/hooks/useSubmitErrors/useSubmitErrors';
import { accountSettingsSchema, type AccountSettingsFormOutput } from '../../schemas';
import type { AccountSettingsFormValues } from '../../types';
import { getAccountSettingsErrors } from '../../utils/errors';
import {
  isSavedSettings,
  replaceAccount,
  toAccountUpdateRequest,
  toSettingsFormValues,
} from '../../utils/settings';

/** Parameters of {@link useAccountSettingsForm}. */
export interface UseAccountSettingsFormParams {
  /** Account whose settings the form changes, which fills it when it opens. */
  account?: AccountResponse;
  /** Called when the demo refuses the change, to close the settings: a toast tells why. */
  onLocked?: () => void;
}

/** What {@link useAccountSettingsForm} gives to the AccountSettings dialog. */
export interface AccountSettingsForm {
  /** Form of React Hook Form, whose fields the dialog registers. */
  form: UseFormReturn<AccountSettingsFormValues, unknown, AccountSettingsFormOutput>;
  /** Whether the form holds what it just saved, to show « Modifications enregistrées ». */
  isSaved: boolean;
  /** Whether the change is on its way to the API: « Enregistrer » is then disabled. */
  isSaving: boolean;
  /** Error of the whole form, such as a lost network, or `undefined`. */
  formError: string | undefined;
  /** Handler of the submit event of the form, from « Enregistrer » or the Enter key. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/**
 * State and sending of the form of the settings of an account: its name in Fanal, its usual
 * slots, its signature and the review of the posts of the editors, checked with the rules of the
 * API, then sent together. Once saved, the form shows the values as the API stored them, the
 * list of the accounts takes the account changed, and « Modifications enregistrées » stays until
 * the user changes a value again. The errors of the API land on their field, such as a signature
 * too long, or under the form. The refusal of the demo shows in an error toast instead, once
 * `onLocked` closed the settings, which open again on the values of the API.
 *
 * The form fills once, from the account it opens with: a later read of the accounts leaves what
 * the user types.
 *
 * @param params The account to change, and what to do when the demo refuses it.
 * @returns The form, its state and its submit handler.
 */
export function useAccountSettingsForm({
  account,
  onLocked,
}: UseAccountSettingsFormParams = {}): AccountSettingsForm {
  const queryClient = useQueryClient();
  const showDemoLock = useDemoLockToast();
  const form = useForm<AccountSettingsFormValues, unknown, AccountSettingsFormOutput>({
    resolver: zodResolver(accountSettingsSchema),
    defaultValues: toSettingsFormValues(account),
  });
  // Watching every field renders the form again on each change, so that the values read below
  // are those typed.
  useWatch({ control: form.control });
  const [savedValues, setSavedValues] = useState<AccountSettingsFormValues>();
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });
  const { mutateAsync, isPending } = useMutation({ mutationFn: updateAccount });

  const submit = form.handleSubmit(async (formValues) => {
    if (!account) {
      return;
    }
    clearFormError();
    let saved: AccountResponse;
    try {
      saved = await mutateAsync({
        accountId: account.id,
        changes: toAccountUpdateRequest(formValues),
      });
    } catch (error) {
      if (showDemoLock(error)) {
        onLocked?.();
        return;
      }
      showErrors(getAccountSettingsErrors(error));
      return;
    }
    queryClient.setQueryData<AccountListResponse>(ACCOUNTS_QUERY_KEY, (list) =>
      replaceAccount({ list, account: saved }),
    );
    const savedFormValues = toSettingsFormValues(saved);
    form.reset(savedFormValues);
    setSavedValues(savedFormValues);
  });

  return {
    form,
    isSaved: isSavedSettings({ values: form.getValues(), savedValues }),
    isSaving: isPending,
    formError,
    submit,
  };
}
