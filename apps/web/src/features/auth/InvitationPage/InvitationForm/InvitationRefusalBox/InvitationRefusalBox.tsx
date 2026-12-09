import { Callout } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { calloutLink } from '../../../../../styles/links.css';
import { AUTH_MESSAGES } from '../../../constants/messages';
import { AUTH_PROBLEM_CODES } from '../../../constants/problems';
import { INVITATION_TEXTS } from '../../constants';
import { formatElsewhereAdvice } from '../../utils';
import type { InvitationRefusal } from '../hooks/useInvitationForm/useInvitationForm';

/** Props of {@link InvitationRefusalBox}. */
export interface InvitationRefusalBoxProps {
  /** Why the account of the address cannot join; nothing renders without one. */
  refusal?: InvitationRefusal;
  /** Name of the admin who invites, whom an account of another workspace asks; none once gone. */
  invitedBy?: string | null;
}

/**
 * Why the account of an invitation cannot join, under the button, as the Invitation mockup
 * tells it: a member already reads « Aller à la connexion »; an account of another workspace
 * learns to ask the admin who invites for another address.
 */
export function InvitationRefusalBox({ refusal, invitedBy }: InvitationRefusalBoxProps) {
  if (refusal === AUTH_PROBLEM_CODES.alreadyMember) {
    return (
      <Callout tone="danger" message={AUTH_MESSAGES.alreadyMember}>
        <Link to="/connexion" className={calloutLink}>
          {INVITATION_TEXTS.goToLogin}
        </Link>
      </Callout>
    );
  }
  if (refusal === AUTH_PROBLEM_CODES.memberElsewhere) {
    return (
      <Callout
        tone="danger"
        title={AUTH_MESSAGES.memberElsewhere}
        message={formatElsewhereAdvice(invitedBy)}
      />
    );
  }
  return null;
}
