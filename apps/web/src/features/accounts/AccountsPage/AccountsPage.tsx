import { Button } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useState } from 'react';
import { useStore } from 'zustand';

import { accountsQueryOptions } from '../../../api/accounts';
import { sessionStore } from '../../../api/session/store';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useCanManageTeam } from '../../../hooks/useCanManageTeam/useCanManageTeam';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { parseAccountsSearch } from '../../../router/utils/accounts';
import { TeamSection } from '../../team/TeamSection/TeamSection';
import { formatWorkspaceLabel } from '../../team/utils/labels';
import { ConnectAccountDialog } from '../ConnectAccountDialog/ConnectAccountDialog';
import { ConnectedAccounts } from '../ConnectedAccounts/ConnectedAccounts';
import { ACCOUNTS_TEXTS } from '../constants/texts';
import { useConnectAccount } from '../hooks/useConnectAccount/useConnectAccount';
import { useFailedConnectionToast } from '../hooks/useFailedConnectionToast/useFailedConnectionToast';
import * as styles from './AccountsPage.css';

/**
 * "Comptes et équipe" page of the Accounts mockup, at `/comptes`: the name of the workspace above
 * the title, the connected accounts, then the team. An admin opens the ConnectAccount dialog from
 * « Connecter un compte » or the tile « Ajouter un compte ». The network sends the browser back
 * here: `?connecte=<id>` opens the dialog on « C’est fait », which drops the parameter once
 * closed; `?echec=<reason>` shows a toast.
 */
export function AccountsPage() {
  useDocumentTitle(PAGES.accounts.documentTitle);
  const workspaceName = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.name,
  );
  // The router keeps a parameter that its validation leaves out, so the search is checked again.
  const { connecte, echec } = parseAccountsSearch(useSearch({ from: '/app/comptes' }));
  const navigate = useNavigate();
  const canConnect = useCanManageTeam();
  const connection = useConnectAccount();
  const { data } = useQuery(accountsQueryOptions());
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  // Each opening mounts a new dialog, which starts at the choice of the network.
  const [connectCount, setConnectCount] = useState(0);
  useFailedConnectionToast(echec);

  const isDone = connecte !== undefined;
  const connectedNetwork = data?.items.find(({ id }) => id === connecte)?.network;

  /** Opens the ConnectAccount dialog at its first step. */
  function openConnect() {
    setConnectCount((count) => count + 1);
    setIsConnectOpen(true);
  }

  /** Closes the dialog, and drops the account connected from the address. */
  function closeConnect() {
    setIsConnectOpen(false);
    if (isDone) {
      void navigate({ to: '/comptes', search: {}, replace: true });
    }
  }

  const actions = canConnect ? (
    <Button variant="primary" icon="plus" onClick={openConnect}>
      {ACCOUNTS_TEXTS.connect}
    </Button>
  ) : undefined;

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow={formatWorkspaceLabel(workspaceName)}
        title={PAGES.accounts.title}
        actions={actions}
      />
      <ConnectedAccounts canConnect={canConnect} onConnect={openConnect} />
      <TeamSection />
      <ConnectAccountDialog
        key={connectCount}
        open={isConnectOpen || isDone}
        workspaceName={workspaceName}
        isDone={isDone}
        connectedNetwork={connectedNetwork}
        isConnecting={connection.isConnecting}
        onConnect={(network) => {
          void connection.connect(network);
        }}
        onClose={closeConnect}
      />
    </div>
  );
}
