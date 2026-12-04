import { Button, TextField } from '@fanal/ui';
import { useEffect } from 'react';

import { AUTH_MESSAGES } from '../../constants/messages';
import { SERVER_ERROR_TYPE } from '../../constants/forms';
import { FormAlert } from '../../FormAlert/FormAlert';
import { FORGOT_PASSWORD_TEXTS } from '../constants';
import { StepHeading } from '../StepHeading/StepHeading';
import { useNewPasswordForm } from './hooks/useNewPasswordForm/useNewPasswordForm';
import { useResetLinkAccount } from './hooks/useResetLinkAccount/useResetLinkAccount';
import * as styles from './NewPasswordStep.css';

/** Props of {@link NewPasswordStep}. */
export interface NewPasswordStepProps {
  /** Token of the link, from the `jeton` parameter of the page. */
  token?: string;
  /** Called once the new password is saved, to show "Mot de passe modifié". */
  onReset?: () => unknown;
  /** Called when the API refuses the link, on opening or on saving, to ask for a new one. */
  onInvalidLink?: () => unknown;
}

/**
 * "Nouveau mot de passe" of the ForgotPassword mockup, the page of the link of the e-mail: it
 * names the account of the link once the API told it, then asks for the new password and its
 * confirmation. The line of the rules turns green or red as the user types, the confirmation
 * tells as soon as it differs, and "Enregistrer le mot de passe" waits for both. A link that no
 * longer works calls `onInvalidLink` as soon as the API tells it.
 */
export function NewPasswordStep({ token = '', onReset, onInvalidLink }: NewPasswordStepProps) {
  const { email, isInvalid } = useResetLinkAccount({ token });
  const { form, ruleState, isMismatch, canSave, formError, submit } = useNewPasswordForm({
    token,
    onReset,
    onInvalidLink,
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (isInvalid) {
      onInvalidLink?.();
    }
  }, [isInvalid, onInvalidLink]);

  const passwordError =
    errors.password?.type === SERVER_ERROR_TYPE ? errors.password.message : undefined;
  const confirmationError = isMismatch ? AUTH_MESSAGES.passwordsDiffer : undefined;
  const accountLine =
    email === undefined ? undefined : `${FORGOT_PASSWORD_TEXTS.accountOf} ${email}`;

  return (
    <div className={styles.step}>
      <StepHeading title={FORGOT_PASSWORD_TEXTS.resetTitle} description={accountLine} />
      <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
        <TextField
          {...form.register('password')}
          label={FORGOT_PASSWORD_TEXTS.newPasswordLabel}
          type="password"
          autoComplete="new-password"
          hint={
            <span className={styles.rule({ state: ruleState })}>
              {FORGOT_PASSWORD_TEXTS.passwordRule}
            </span>
          }
          error={passwordError}
        />
        <TextField
          {...form.register('confirmation')}
          label={FORGOT_PASSWORD_TEXTS.confirmationLabel}
          type="password"
          autoComplete="new-password"
          error={confirmationError}
        />
        <Button
          type="submit"
          variant="primary"
          disabled={!canSave || isSubmitting}
          className={styles.submit}
        >
          {FORGOT_PASSWORD_TEXTS.save}
        </Button>
        <FormAlert>{formError}</FormAlert>
      </form>
    </div>
  );
}
