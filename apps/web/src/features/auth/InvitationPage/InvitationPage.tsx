import { useSearch } from '@tanstack/react-router';

import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { AuthCardPage } from '../AuthCardPage/AuthCardPage';
import { INVITATION_DOCUMENT_TITLE } from './constants';
import { InvitationSteps } from './InvitationSteps/InvitationSteps';

/**
 * Page of the link of an invitation (`/invitation?jeton=`), with the structure of the Signup
 * mockup: in the wide card under the brand, the form that joins the workspace of the invitation,
 * with a new account or the one of the address, or the link that no longer works. Another link
 * opened in the same tab starts again.
 */
export function InvitationPage() {
  useDocumentTitle(INVITATION_DOCUMENT_TITLE);
  const { jeton } = useSearch({ from: '/public/invitation' });

  return (
    <AuthCardPage width="wide">
      <InvitationSteps key={jeton ?? ''} token={jeton} />
    </AuthCardPage>
  );
}
