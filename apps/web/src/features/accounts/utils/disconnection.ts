import { isNetwork } from '@fanal/ui';

import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import type { AccountListResponse } from '../../../api/types';
import { ACCOUNT_PROBLEM_CODES, ACCOUNT_SETTINGS_MESSAGES } from '../constants/forms';
import {
  ACCOUNT_DEMONSTRATIVES,
  DEFAULT_ACCOUNT_DEMONSTRATIVE,
  DISCONNECT_ACCOUNT_TEXTS,
} from '../constants/texts';

/**
 * Writes the warning beside « Déconnecter », which tells what the account loses.
 *
 * @param network Network of the account, possibly one that the app does not know.
 * @returns Such as « Fanal ne pourra plus publier sur cette page. », « … sur ce compte. » for an
 *   unknown network.
 */
export function formatDisconnectWarning(network?: string): string {
  const demonstrative = isNetwork(network)
    ? ACCOUNT_DEMONSTRATIVES[network]
    : DEFAULT_ACCOUNT_DEMONSTRATIVE;
  return `${DISCONNECT_ACCOUNT_TEXTS.warningStart} ${demonstrative}.`;
}

/**
 * Tells whether a value is a count of posts: a whole number, zero or more.
 *
 * @param value Value of any type, such as `scheduled` read from the API.
 * @returns Whether it is a count.
 */
function isPostCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/**
 * Writes what the confirmation of a disconnection tells: the scheduled posts that go back to the
 * drafts, then the statistics that stay.
 *
 * @param scheduled Scheduled posts of the account, as the list of the accounts counts them.
 * @returns Such as « Les 6 publications programmées sur ce compte repasseront en brouillon. Les
 *   statistiques passées sont conservées. »; a sentence without a count for a value that is not
 *   one.
 * @example formatDisconnectConsequence(1)
 * // 'La publication programmée sur ce compte repassera en brouillon. Les statistiques…'
 */
export function formatDisconnectConsequence(scheduled?: unknown): string {
  const { the, scheduledOther, scheduledOne, scheduledNone, scheduledUnknown, statsKept } =
    DISCONNECT_ACCOUNT_TEXTS;
  if (!isPostCount(scheduled)) {
    return `${scheduledUnknown} ${statsKept}`;
  }
  if (scheduled === 0) {
    return `${scheduledNone} ${statsKept}`;
  }
  if (scheduled === 1) {
    return `${scheduledOne} ${statsKept}`;
  }
  return `${the} ${String(scheduled)} ${scheduledOther} ${statsKept}`;
}

/** Parameters of {@link removeAccount}. */
export interface RemoveAccountParams {
  /** Accounts of the workspace, as the cache holds them; `undefined` before their first read. */
  list?: AccountListResponse;
  /** Id of the account disconnected. */
  accountId: string;
}

/**
 * Takes an account disconnected out of the accounts of the workspace, as the API lists them no
 * more.
 *
 * @param params The accounts and the account to take out.
 * @returns A new list without it, or `undefined` without a list.
 */
export function removeAccount({ list, accountId }: RemoveAccountParams) {
  if (!list) {
    return undefined;
  }
  return { ...list, items: list.items.filter(({ id }) => id !== accountId) };
}

/**
 * Tells what the failure of a disconnection means for the admin.
 *
 * @param error Error of `disconnectAccount`, of any kind.
 * @returns The message to show, or `undefined` when the account was disconnected already, which
 *   counts as done.
 */
export function readDisconnectionFailure(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) {
    return DISCONNECT_ACCOUNT_TEXTS.failed;
  }
  const code = getProblemCode(error);
  if (code === ACCOUNT_PROBLEM_CODES.accountNotFound) {
    return undefined;
  }
  const isRefused = code === ACCOUNT_PROBLEM_CODES.roleNotAllowed;
  return isRefused ? ACCOUNT_SETTINGS_MESSAGES.roleNotAllowed : DISCONNECT_ACCOUNT_TEXTS.failed;
}
