import { useQuery } from '@tanstack/react-query';
import { Navigate, useParams } from '@tanstack/react-router';

import { accountsQueryOptions } from '../../../api/accounts';
import { useCanManageTeam } from '../../../hooks/useCanManageTeam/useCanManageTeam';
import { AccountSettingsDialog } from '../AccountSettingsDialog/AccountSettingsDialog';
import { useCloseSettings } from '../hooks/useCloseSettings/useCloseSettings';

/**
 * Settings of an account at `/comptes/<id>`, over the accounts page: the AccountSettings dialog
 * on the account of the address, which closes back to `/comptes`, the focus on « Paramètres »
 * again. The route loads the accounts first and shows the not found page for an id that the
 * workspace does not have. Only an admin changes an account: another member goes back to
 * `/comptes`, as the API would refuse the change.
 */
export function AccountSettingsRoute() {
  const { accountId } = useParams({ from: '/app/comptes/$accountId' });
  const { isClosing, close } = useCloseSettings();
  const canManage = useCanManageTeam();
  const { data } = useQuery(accountsQueryOptions());
  const account = data?.items.find(({ id }) => id === accountId);

  if (!canManage) {
    return <Navigate to="/comptes" search={{}} replace />;
  }

  return (
    <AccountSettingsDialog
      key={accountId}
      open={account !== undefined && !isClosing}
      account={account}
      onClose={close}
    />
  );
}
