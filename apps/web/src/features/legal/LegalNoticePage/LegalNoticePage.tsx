import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { LEGAL_NOTICE } from '../constants/documents';
import { LegalPage } from '../LegalPage/LegalPage';

/**
 * Mentions légales (`/mentions-legales`), from the LegalNotice and MobileLegal mockups: who
 * publishes Fanal, its hosts, the terms of use, the brands and a link to the privacy policy.
 */
export function LegalNoticePage() {
  useDocumentTitle(PAGES.legalNotice.documentTitle);

  return <LegalPage document={LEGAL_NOTICE} />;
}
