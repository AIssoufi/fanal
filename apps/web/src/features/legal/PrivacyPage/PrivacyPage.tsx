import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { PRIVACY_POLICY } from '../constants/documents';
import { LegalPage } from '../LegalPage/LegalPage';

/**
 * Politique de confidentialité (`/confidentialite`), from the Privacy and MobileLegal mockups:
 * who processes the data, which data, the hosts, how long, the cookie and the rights.
 */
export function PrivacyPage() {
  useDocumentTitle(PAGES.privacy.documentTitle);

  return <LegalPage document={PRIVACY_POLICY} />;
}
