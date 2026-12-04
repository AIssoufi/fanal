import { useSearch } from '@tanstack/react-router';

import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { AuthCardPage } from '../AuthCardPage/AuthCardPage';
import { PasswordResetSteps } from './PasswordResetSteps/PasswordResetSteps';

/**
 * Password reset page (`/mot-de-passe-oublie`), from the ForgotPassword mockup: in a narrow card
 * under the brand, the request of a link by e-mail, or, with the `jeton` of the link, the choice
 * of the new password. Another link opened in the same tab starts the steps again.
 */
export function ForgotPasswordPage() {
  useDocumentTitle(PAGES.forgotPassword.documentTitle);
  const { jeton } = useSearch({ from: '/public/mot-de-passe-oublie' });

  return (
    <AuthCardPage width="narrow">
      <PasswordResetSteps key={jeton ?? ''} token={jeton} />
    </AuthCardPage>
  );
}
