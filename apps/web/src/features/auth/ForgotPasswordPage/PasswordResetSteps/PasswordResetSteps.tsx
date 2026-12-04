import { AuthLink } from '../../AuthLink/AuthLink';
import { CheckInboxStep } from '../CheckInboxStep/CheckInboxStep';
import { FORGOT_PASSWORD_TEXTS } from '../constants';
import { useForgotPasswordFlow } from './hooks/useForgotPasswordFlow/useForgotPasswordFlow';
import { NewPasswordStep } from '../NewPasswordStep/NewPasswordStep';
import { PasswordChangedStep } from '../PasswordChangedStep/PasswordChangedStep';
import { RequestStep } from '../RequestStep/RequestStep';
import * as styles from './PasswordResetSteps.css';

/** Props of {@link PasswordResetSteps}. */
export interface PasswordResetStepsProps {
  /**
   * Token of the link that opened the page: the steps start on the new password with one, on the
   * request of a link without.
   */
  token?: string;
}

/**
 * Content of the card of the password reset, which shows one step of the ForgotPassword mockup at
 * a time: the request of a link, then "Vérifiez votre boîte mail"; or, from the link, the new
 * password, then "Mot de passe modifié", or back to the request when the link no longer works.
 * "Retour à la connexion" closes every step but the last. The title of each step that replaces
 * another takes the focus. Give it a new key when the token changes, so that it starts again.
 */
export function PasswordResetSteps({ token }: PasswordResetStepsProps) {
  const flow = useForgotPasswordFlow({ token });
  const isOver = flow.step === 'done';

  return (
    <>
      {flow.step === 'request' && (
        <RequestStep
          isLinkInvalid={flow.isLinkInvalid}
          autoFocus={flow.hasMoved}
          onSent={flow.showSent}
        />
      )}
      {flow.step === 'sent' && <CheckInboxStep email={flow.email} autoFocus={flow.hasMoved} />}
      {flow.step === 'reset' && (
        <NewPasswordStep
          token={token}
          onReset={flow.showDone}
          onInvalidLink={flow.showInvalidLink}
        />
      )}
      {isOver && <PasswordChangedStep autoFocus={flow.hasMoved} />}
      {!isOver && (
        <p className={styles.backToLogin}>
          <AuthLink to="/connexion">{FORGOT_PASSWORD_TEXTS.backToLogin}</AuthLink>
        </p>
      )}
    </>
  );
}
