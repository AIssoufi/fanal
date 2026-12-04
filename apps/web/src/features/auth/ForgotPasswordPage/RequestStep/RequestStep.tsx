import { Button, TextField } from '@fanal/ui';

import { PAGES } from '../../../../router/constants';
import { AUTH_MESSAGES } from '../../constants/messages';
import { FormAlert } from '../../FormAlert/FormAlert';
import { FORGOT_PASSWORD_TEXTS } from '../constants';
import { StepHeading } from '../StepHeading/StepHeading';
import { useResetRequestForm } from './hooks/useResetRequestForm/useResetRequestForm';
import * as styles from './RequestStep.css';

/** Props of {@link RequestStep}. */
export interface RequestStepProps {
  /**
   * Whether the step opens because the link of an e-mail no longer works, which it then tells
   * above the field.
   *
   * @default false
   */
  isLinkInvalid?: boolean;
  /**
   * Whether the title takes the focus when the step appears, as when it replaces another one.
   *
   * @default false
   */
  autoFocus?: boolean;
  /** Called with the address sent, without its blanks, once the API took the request. */
  onSent?: (email: string) => unknown;
}

/**
 * First step of the ForgotPassword mockup, "Mot de passe oublié": the address of the account and
 * "Envoyer le lien". The address follows the rules of the sign-in; the errors of the API, such
 * as too many requests, show under the button.
 */
export function RequestStep({
  isLinkInvalid = false,
  autoFocus = false,
  onSent,
}: RequestStepProps) {
  const { form, formError, submit } = useResetRequestForm({ onSent });
  const { errors, isSubmitting } = form.formState;

  return (
    <div className={styles.step}>
      <StepHeading
        title={PAGES.forgotPassword.title}
        description={FORGOT_PASSWORD_TEXTS.requestDescription}
        autoFocus={autoFocus}
      />
      {isLinkInvalid && <FormAlert>{AUTH_MESSAGES.invalidResetLink}</FormAlert>}
      <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
        <TextField
          {...form.register('email')}
          label={FORGOT_PASSWORD_TEXTS.emailLabel}
          type="email"
          autoComplete="email"
          error={errors.email?.message}
        />
        <Button type="submit" variant="primary" disabled={isSubmitting} className={styles.submit}>
          {FORGOT_PASSWORD_TEXTS.send}
        </Button>
        <FormAlert>{formError}</FormAlert>
      </form>
    </div>
  );
}
