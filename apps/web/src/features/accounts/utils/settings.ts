import { isNetwork } from '@fanal/ui';

import type {
  AccountListResponse,
  AccountResponse,
  AccountUpdateRequest,
} from '../../../api/types';
import { countCharacters, stripBlanks } from '../../auth/utils/rules';
import { EMPTY_SETTINGS_VALUES, SIGNATURE_MAX_LENGTH } from '../constants/settings';
import {
  ACCOUNT_NOUNS,
  ACCOUNT_SETTINGS_TEXTS,
  DEFAULT_ACCOUNT_NOUN,
  META_SEPARATOR,
  RECONNECT_TEXTS,
} from '../constants/texts';
import type { AccountSettingsFormValues, SignatureIssue } from '../types';
import { networkNameOf } from './networks';
import { normalizeSlots } from './slots';

/**
 * Finds the rule that the signature of an account breaks, as the API checks it: its length once
 * its surrounding blanks are removed.
 *
 * @param signature Signature as typed.
 * @returns `string_too_long` past {@link SIGNATURE_MAX_LENGTH} characters, otherwise `undefined`.
 * @example findSignatureIssue('  À bientôt  ') // undefined
 */
export function findSignatureIssue(signature: string): SignatureIssue | undefined {
  const isTooLong = countCharacters(stripBlanks(signature)) > SIGNATURE_MAX_LENGTH;
  return isTooLong ? 'string_too_long' : undefined;
}

/**
 * Writes the hint of « Nom affiché dans Fanal », which tells that the network keeps its own name.
 *
 * @param network Network of the account, possibly one that the app does not know.
 * @returns Such as « Visible seulement par l’équipe. Le nom de la page sur Facebook ne change
 *   pas. », or « … du compte sur le réseau … » for an unknown network.
 */
export function formatNameHint(network?: string): string {
  const noun = isNetwork(network) ? ACCOUNT_NOUNS[network] : DEFAULT_ACCOUNT_NOUN;
  const networkName = networkNameOf(network) ?? RECONNECT_TEXTS.theNetwork;
  const { nameHintStart, on, nameHintEnd } = ACCOUNT_SETTINGS_TEXTS;
  return `${nameHintStart} ${noun} ${on} ${networkName} ${nameHintEnd}`;
}

/**
 * Names the network, the name in Fanal and the handle of an account, under the title of its
 * settings.
 *
 * @param account Account of the workspace.
 * @returns Such as « Facebook · Maison Lumen · @maisonlumen », without the parts it lacks; empty
 *   without an account.
 */
export function formatSettingsMeta(
  account?: Pick<AccountResponse, 'network' | 'display_name' | 'handle'>,
): string {
  if (!account) {
    return '';
  }
  const parts = [networkNameOf(account.network), account.display_name, account.handle];
  return parts.filter(Boolean).join(META_SEPARATOR);
}

/**
 * Gives the values of the form of the settings from the account that the API answered.
 *
 * @param account Account of the workspace, possibly missing.
 * @returns Its name in Fanal and its settings, the slots sorted; empty values without an account
 *   or without settings.
 */
export function toSettingsFormValues(account?: AccountResponse): AccountSettingsFormValues {
  const settings = account?.settings;
  return {
    name: account?.display_name ?? EMPTY_SETTINGS_VALUES.name,
    slots: normalizeSlots(settings?.slots),
    signature: settings?.signature ?? EMPTY_SETTINGS_VALUES.signature,
    requiresReview: settings?.requires_review ?? EMPTY_SETTINGS_VALUES.requiresReview,
  };
}

/**
 * Turns the valid values of the form into the body of `PATCH /accounts/{account_id}`.
 *
 * @param values Values of the form once checked.
 * @returns The body, which sends the four values.
 */
export function toAccountUpdateRequest(values: AccountSettingsFormValues): AccountUpdateRequest {
  return {
    display_name: values.name,
    slots: [...values.slots],
    signature: values.signature,
    requires_review: values.requiresReview,
  };
}

/** Parameters of {@link isSavedSettings}. */
export interface IsSavedSettingsParams {
  /** Values of the form, as typed now. */
  values: AccountSettingsFormValues;
  /** Values of the form when it was last saved, or `undefined` when it was not saved here. */
  savedValues: AccountSettingsFormValues | undefined;
}

/**
 * Tells whether the form holds what it last saved, so that « Modifications enregistrées » stays
 * until the user changes a value again, as in the AccountSettings mockup.
 *
 * @param params The values typed and those saved.
 * @returns Whether every value is the one saved.
 */
export function isSavedSettings({ values, savedValues }: IsSavedSettingsParams): boolean {
  if (!savedValues) {
    return false;
  }
  const isSameText = values.name === savedValues.name && values.signature === savedValues.signature;
  const isSameReview = values.requiresReview === savedValues.requiresReview;
  const isSameSlots = values.slots.join() === savedValues.slots.join();
  return isSameText && isSameReview && isSameSlots;
}

/** Parameters of {@link replaceAccount}. */
export interface ReplaceAccountParams {
  /** Accounts of the workspace, as the cache holds them; none while they are not read. */
  list?: AccountListResponse;
  /** Account as the API answered it after a change. */
  account: AccountResponse;
}

/**
 * Puts an account changed in the list of the accounts, at its place.
 *
 * @param params The list and the account.
 * @returns A new list with the account replaced; the list as it is when it lacks the account,
 *   and `undefined` without a list.
 */
export function replaceAccount({
  list,
  account,
}: ReplaceAccountParams): AccountListResponse | undefined {
  if (!list) {
    return undefined;
  }
  const items = list.items.map((item) => (item.id === account.id ? account : item));
  return { ...list, items };
}
