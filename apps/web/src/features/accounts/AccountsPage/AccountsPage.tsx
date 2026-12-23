import { Button } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';
import { Outlet, useMatch, useNavigate, useSearch } from '@tanstack/react-router';
import { useState } from 'react';
import { useStore } from 'zustand';

import { accountsQueryOptions } from '../../../api/accounts';
import { sessionStore } from '../../../api/session/store';
import type { AccountResponse } from '../../../api/types';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useCanManageTeam } from '../../../hooks/useCanManageTeam/useCanManageTeam';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useFocusRequest } from '../../../hooks/useFocusRequest/useFocusRequest';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { parseAccountsSearch } from '../../../router/utils/accounts';
import { TeamSection } from '../../team/TeamSection/TeamSection';
import { formatWorkspaceLabel } from '../../team/utils/labels';
import { ConnectAccountDialog } from '../ConnectAccountDialog/ConnectAccountDialog';
import { ConnectedAccounts } from '../ConnectedAccounts/ConnectedAccounts';
import { ACCOUNTS_TEXTS } from '../constants/texts';
import { useAffectedPostsSummary } from '../hooks/useAffectedPostsSummary/useAffectedPostsSummary';
import { useConnectAccount } from '../hooks/useConnectAccount/useConnectAccount';
import { useFailedConnectionToast } from '../hooks/useFailedConnectionToast/useFailedConnectionToast';
import { ReconnectDialog } from '../ReconnectDialog/ReconnectDialog';
import { readConnectionState } from '../utils/expiry';
import * as styles from './AccountsPage.css';
import { AccountsTitleFocusContext } from './context';

/**
 * "Comptes et équipe" page of the Accounts mockup, at `/comptes`: the name of the workspace above
 * the title, the connected accounts, then the team. An admin opens the ConnectAccount dialog from
 * « Connecter un compte » or the tile « Ajouter un compte », and the Reconnect dialog from
 * « Reconnecter » on an account that expires, or from « Reconnecter » of the dashboard, which
 * opens `?reconnecter=<id>`, dropped once the dialog closes. The network sends the browser back
 * here: `?connecte=<id>` opens the ConnectAccount dialog on « C’est fait », `?reconnecte=<id>`
 * the Reconnect dialog on « Compte reconnecté », each dropping the parameter once closed;
 * `?echec=<reason>` shows a toast. `/comptes/<id>` renders the settings of an account over the
 * page, which then takes their title in the browser tab, and may ask to focus the title of the
 * page, once the account they show is disconnected.
 */
export function AccountsPage() {
  const settingsMatch = useMatch({ from: '/app/comptes/$accountId', shouldThrow: false });
  const isSettingsOpen = settingsMatch !== undefined;
  useDocumentTitle(
    isSettingsOpen ? PAGES.accountSettings.documentTitle : PAGES.accounts.documentTitle,
  );
  const workspaceName = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.name,
  );
  // The router keeps a parameter that its validation leaves out, so the search is checked again.
  const { connecte, reconnecte, reconnecter, echec, reseau } = parseAccountsSearch(
    useSearch({ from: '/app/comptes' }),
  );
  const navigate = useNavigate();
  const title = useFocusRequest<HTMLHeadingElement>();
  const canConnect = useCanManageTeam();
  const timeZone = useUserTimeZone();
  const { data } = useQuery(accountsQueryOptions());
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  // Each opening mounts a new dialog, which starts at the choice of the network.
  const [connectCount, setConnectCount] = useState(0);
  // Account whose « Reconnecter » the admin chose, as its card showed it.
  const [chosenAccount, setChosenAccount] = useState<AccountResponse>();
  useFailedConnectionToast({ failure: echec, network: reseau });

  const isDone = connecte !== undefined;
  const connectedNetwork = data?.items.find(({ id }) => id === connecte)?.network;
  const isReconnected = reconnecte !== undefined;
  // Account that « Reconnecter » of the dashboard named, once the list knows it, for an admin.
  const requestedAccount = canConnect
    ? data?.items.find(({ id }) => id === reconnecter)
    : undefined;
  const isReconnectOpen =
    chosenAccount !== undefined || isReconnected || requestedAccount !== undefined;
  // Once renewed, the account comes from the list, read again; before, from the card chosen.
  const accountToReconnect = isReconnected
    ? data?.items.find(({ id }) => id === reconnecte)
    : (data?.items.find(({ id }) => id === chosenAccount?.id) ?? chosenAccount ?? requestedAccount);
  const affectedPosts = useAffectedPostsSummary({
    account: accountToReconnect,
    enabled: isReconnectOpen && !isReconnected,
  });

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

  /** Closes the Reconnect dialog, and drops its account from the address. */
  function closeReconnect() {
    setChosenAccount(undefined);
    if (isReconnected || reconnecter !== undefined) {
      void navigate({ to: '/comptes', search: {}, replace: true });
    }
  }

  /** Closes the dialog whose connection the demo refuses: its toast shows on the page. */
  function closeDialogs() {
    closeConnect();
    closeReconnect();
  }

  const connection = useConnectAccount({ onLocked: closeDialogs });

  /** Sends the admin to the network of the account to reconnect. */
  function reconnect() {
    if (accountToReconnect) {
      void connection.reconnect(accountToReconnect.id);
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
        titleRef={title.ref}
        actions={actions}
      />
      <ConnectedAccounts
        canConnect={canConnect}
        onConnect={openConnect}
        onReconnect={setChosenAccount}
      />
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
      <ReconnectDialog
        open={isReconnectOpen}
        account={accountToReconnect}
        connectionState={readConnectionState({ account: accountToReconnect, timeZone })}
        isDone={isReconnected}
        affectedPosts={affectedPosts}
        isReconnecting={connection.isConnecting}
        onReconnect={reconnect}
        onClose={closeReconnect}
      />
      <AccountsTitleFocusContext value={title.requestFocus}>
        <Outlet />
      </AccountsTitleFocusContext>
    </div>
  );
}
