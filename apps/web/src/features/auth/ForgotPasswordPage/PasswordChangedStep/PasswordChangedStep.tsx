import { buttonRecipe } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { FORGOT_PASSWORD_TEXTS } from '../constants';
import { StatusStep } from '../../StatusStep/StatusStep';

/** Class of the link "Se connecter", drawn as the primary button of the mockup. */
const LOG_IN_CLASS_NAME = buttonRecipe({ variant: 'primary' });

/** Props of {@link PasswordChangedStep}. */
export interface PasswordChangedStepProps {
  /**
   * Whether the title takes the focus when the step appears, as when it replaces the form.
   *
   * @default false
   */
  autoFocus?: boolean;
}

/**
 * "Mot de passe modifié" of the ForgotPassword mockup, once the new password is saved: the tick,
 * the reminder that the other devices were signed out, and "Se connecter", which opens the
 * sign-in page. Must be rendered inside a router, for its link.
 */
export function PasswordChangedStep({ autoFocus = false }: PasswordChangedStepProps) {
  return (
    <StatusStep
      icon="check"
      title={FORGOT_PASSWORD_TEXTS.doneTitle}
      description={FORGOT_PASSWORD_TEXTS.doneDescription}
      autoFocus={autoFocus}
    >
      <Link to="/connexion" className={LOG_IN_CLASS_NAME}>
        {FORGOT_PASSWORD_TEXTS.logIn}
      </Link>
    </StatusStep>
  );
}
