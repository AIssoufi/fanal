import { AuthLink } from '../../AuthLink/AuthLink';
import { StatusStep } from '../../StatusStep/StatusStep';
import { INVITATION_TEXTS } from '../constants';

/** Props of {@link InvalidInvitation}. */
export interface InvalidInvitationProps {
  /**
   * Whether the title takes the focus when it appears, as when it replaces the form whose button
   * the user pressed.
   *
   * @default false
   */
  autoFocus?: boolean;
}

/**
 * Page of the link of an invitation that no longer works: unknown, replaced, accepted or expired.
 * It tells to ask for a new invitation, with the mark and the layout of the status steps of the
 * ForgotPassword mockup, then "Retour à la connexion".
 */
export function InvalidInvitation({ autoFocus = false }: InvalidInvitationProps) {
  return (
    <StatusStep
      icon="link"
      title={INVITATION_TEXTS.invalidTitle}
      description={INVITATION_TEXTS.invalidDescription}
      autoFocus={autoFocus}
    >
      <AuthLink to="/connexion">{INVITATION_TEXTS.backToLogin}</AuthLink>
    </StatusStep>
  );
}
