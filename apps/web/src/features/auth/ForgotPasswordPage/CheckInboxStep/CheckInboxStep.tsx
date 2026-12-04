import { Button } from '@fanal/ui';

import { FormAlert } from '../../FormAlert/FormAlert';
import { FORGOT_PASSWORD_TEXTS } from '../constants';
import { StatusStep } from '../../StatusStep/StatusStep';
import { useResendLink } from './hooks/useResendLink/useResendLink';

/** Props of {@link CheckInboxStep}. */
export interface CheckInboxStepProps {
  /** Address of the request, named in the text and sent again by "Renvoyer le lien". */
  email?: string;
  /**
   * Whether the title takes the focus when the step appears, as when it replaces the request.
   *
   * @default false
   */
  autoFocus?: boolean;
}

/**
 * "Vérifiez votre boîte mail" of the ForgotPassword mockup, once a link is asked for: the
 * envelope, the address, how long the link lasts, and "Renvoyer le lien", which turns into "Lien
 * renvoyé" once the new request is taken. A failed new request tells why under the button. The
 * text says "if an account exists", since the API answers the same either way.
 */
export function CheckInboxStep({ email = '', autoFocus = false }: CheckInboxStepProps) {
  const { resend, isResent, isSending, error } = useResendLink({ email });

  return (
    <StatusStep
      icon="mail"
      title={FORGOT_PASSWORD_TEXTS.sentTitle}
      description={`${FORGOT_PASSWORD_TEXTS.sentBefore} ${email}${FORGOT_PASSWORD_TEXTS.sentAfter}`}
      autoFocus={autoFocus}
    >
      <Button variant="secondary" disabled={isSending} onClick={resend}>
        {isResent ? FORGOT_PASSWORD_TEXTS.resent : FORGOT_PASSWORD_TEXTS.resend}
      </Button>
      <FormAlert>{error}</FormAlert>
    </StatusStep>
  );
}
