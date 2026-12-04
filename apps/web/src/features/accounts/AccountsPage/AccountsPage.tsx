import { useStore } from 'zustand';

import { sessionStore } from '../../../api/session/store';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { TeamSection } from '../../team/TeamSection/TeamSection';
import { formatWorkspaceLabel } from '../../team/utils/labels';
import * as styles from './AccountsPage.css';

/**
 * "Comptes et équipe" page of the Accounts mockup, at `/comptes`: the name of the workspace above
 * the title, then the team. The connected accounts and "Connecter un compte" come with ticket
 * T17.
 */
export function AccountsPage() {
  useDocumentTitle(PAGES.accounts.documentTitle);
  const workspaceName = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.name,
  );

  return (
    <div className={styles.page}>
      <PageHeader eyebrow={formatWorkspaceLabel(workspaceName)} title={PAGES.accounts.title} />
      <TeamSection />
    </div>
  );
}
