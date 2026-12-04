import { NETWORKS } from '@fanal/ui';

import type { AccountResponse, Network } from '../../../api/types';
import { NETWORK_NAMED_BY_HANDLE } from '../constants/networks';
import { SELECTED_LABELS } from '../constants/texts';

/** Networks in the order of the design system, which the counters and the tabs follow. */
const NETWORK_ORDER: readonly Network[] = ['facebook', 'linkedin', 'youtube', 'tiktok', 'x'];

/**
 * Says how many accounts the post goes out on, as the head of "Publier sur" does.
 *
 * @param count Number of selected accounts; a negative or non-integer count reads as none.
 * @returns "Aucun compte sélectionné", "1 compte sélectionné" or "3 comptes sélectionnés".
 */
export function formatSelectedLabel(count: number): string {
  const isCount = Number.isInteger(count) && count > 0;
  if (!isCount) {
    return SELECTED_LABELS.none;
  }
  return count === 1 ? SELECTED_LABELS.one : `${String(count)} ${SELECTED_LABELS.many}`;
}

/** Parameters of {@link getChosenAccounts}. */
export interface GetChosenAccountsParams {
  /** Accounts of the workspace, in the order of `GET /accounts`. */
  accounts: readonly AccountResponse[];
  /** Ids of the accounts of the post. */
  accountIds: readonly string[];
}

/**
 * Keeps the accounts of the post among those of the workspace, in their order. An id that is not
 * an account of the workspace any more is left out.
 *
 * @param params The accounts of the workspace and the ids of the post.
 * @returns The accounts of the post.
 */
export function getChosenAccounts({
  accounts,
  accountIds,
}: GetChosenAccountsParams): AccountResponse[] {
  const chosen = new Set(accountIds);
  return accounts.filter(({ id }) => chosen.has(id));
}

/**
 * Gives the networks of some accounts, each once, in the order of the design system: one counter
 * and one preview tab each.
 *
 * @param accounts Accounts of the post.
 * @returns Their networks.
 */
export function getNetworksOf(accounts: readonly Pick<AccountResponse, 'network'>[]): Network[] {
  const networks = new Set(accounts.map(({ network }) => network));
  return NETWORK_ORDER.filter((network) => networks.has(network));
}

/**
 * Names an account of a post as the Published and PublishFailed mockups do: its network, then
 * its name, or its handle on X.
 *
 * @param account Account of the post.
 * @returns "Facebook · Maison Lumen", or "X · @maisonlumen".
 */
export function formatAccountLabel(
  account: Pick<AccountResponse, 'network' | 'display_name' | 'handle'>,
): string {
  const isNamedByHandle = account.network === NETWORK_NAMED_BY_HANDLE;
  const name = isNamedByHandle ? account.handle : account.display_name;
  return `${NETWORKS[account.network].name} · ${name}`;
}
