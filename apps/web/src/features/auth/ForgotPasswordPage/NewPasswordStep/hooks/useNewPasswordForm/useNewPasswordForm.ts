import { zodResolver } from '@hookform/resolvers/zod';
import type { BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

import { confirmPasswordReset } from '../../../../../../api/auth';
import { sessionStore } from '../../../../../../api/session/store';
import { NEW_PASSWORD_DEFAULT_VALUES } from '../../../../constants/forms';
import { useSubmitErrors } from '../../../../hooks/useSubmitErrors/useSubmitErrors';
import { resetPasswordSchema, type ResetPasswordFormOutput } from '../../../../schemas';
import type { NewPasswordFormValues, PasswordRuleState } from '../../../../types';
import { getNewPasswordErrors, isInvalidResetLinkError } from '../../../../utils/resetErrors';
import { getPasswordRuleState, isConfirmationMismatch } from '../../../../utils/rules';

/** Parameters of {@link useNewPasswordForm}. */
export interface UseNewPasswordFormParams {
  /** Token of the link, from the `jeton` parameter of the page. */
  token?: string;
  /** Called once the new password is saved, to show "Mot de passe modifié". */
  onReset?: () => unknown;
  /**
   * Called when the API refuses the link, to ask for a new one. Without it, the form tells it
   * under its button.
   */
  onInvalidLink?: () => unknown;
}

/** What {@link useNewPasswordForm} gives to the new password step. */
export interface NewPasswordForm {
  /** Form of React Hook Form, whose fields the step registers. */
  form: UseFormReturn<NewPasswordFormValues, unknown, ResetPasswordFormOutput>;
  /** How the line of the rules under the new password looks. */
  ruleState: PasswordRuleState;
  /** Whether the confirmation is typed and differs from the new password. */
  isMismatch: boolean;
  /** Whether the password follows the rules and the confirmation repeats it. */
  canSave: boolean;
  /** Error of the whole form, such as a lost network, or `undefined`. */
  formError: string | undefined;
  /** Handler of the submit event of the form. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/**
 * State and sending of the new password of a reset link, as the ForgotPassword mockup: the rules
 * line turns green or red as the user types, the confirmation tells as soon as it differs, and
 * the button waits for both. Once saved, the API has closed every session of the account, so the
 * session of this tab is forgotten too, then `onReset` runs. A refused link calls
 * `onInvalidLink`; the other errors land on the password, or under the button.
 *
 * @param params The token of the link, and what to do once saved or refused.
 * @returns The form, its state and its submit handler.
 */
export function useNewPasswordForm({
  token = '',
  onReset,
  onInvalidLink,
}: UseNewPasswordFormParams = {}): NewPasswordForm {
  const form = useForm<NewPasswordFormValues, unknown, ResetPasswordFormOutput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: NEW_PASSWORD_DEFAULT_VALUES,
  });
  const typedValues = useWatch({ control: form.control });
  const values: NewPasswordFormValues = { ...NEW_PASSWORD_DEFAULT_VALUES, ...typedValues };
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });

  const submit = form.handleSubmit(async ({ password }) => {
    clearFormError();
    try {
      await confirmPasswordReset({ token, password });
    } catch (error) {
      const shouldAskNewLink = isInvalidResetLinkError(error) && onInvalidLink !== undefined;
      if (shouldAskNewLink) {
        await onInvalidLink();
        return;
      }
      showErrors(getNewPasswordErrors(error));
      return;
    }
    sessionStore.getState().closeSession();
    await onReset?.();
  });

  return {
    form,
    ruleState: getPasswordRuleState(values.password),
    isMismatch: isConfirmationMismatch(values),
    canSave: resetPasswordSchema.safeParse(values).success,
    formError,
    submit,
  };
}
