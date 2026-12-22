import { CONNECT_TEXTS } from '../constants/texts';
import { formatSimulatedNotice } from '../utils/networks';
import { CONNECT_STEPS } from './constants';
import type { ConnectStep } from './types';

/**
 * Writes the line above the title of the ConnectAccount dialog: the step out of how many, or the
 * end once the account is connected.
 *
 * @param step Current step; the end when missing.
 * @returns Such as « ÉTAPE 1 SUR 2 », or « TERMINÉ ».
 */
export function formatStepLabel(step?: ConnectStep): string {
  if (step === undefined) {
    return CONNECT_TEXTS.done;
  }
  const rank = CONNECT_STEPS.indexOf(step) + 1;
  return `${CONNECT_TEXTS.step} ${String(rank)} ${CONNECT_TEXTS.of} ${String(CONNECT_STEPS.length)}`;
}

/**
 * Writes the sentence above the networks, with the name of the workspace that the account joins.
 *
 * @param workspaceName Name of the workspace; « de travail » when missing or blank.
 * @returns Such as « Choisissez le réseau du compte à ajouter à l’espace Maison Lumen. ».
 */
export function formatChooseNetwork(workspaceName?: string): string {
  const trimmedName = workspaceName?.trim() ?? '';
  const name = trimmedName === '' ? CONNECT_TEXTS.yourWorkspace : trimmedName;
  return `${CONNECT_TEXTS.choose} ${name}.`;
}

/**
 * Writes the notice of the authorization step: the connection is simulated, and what it adds.
 *
 * @param network Network of the account.
 * @returns Such as « La connexion à LinkedIn est simulée : … Fanal ajoute un compte simulé au nom
 *   de l’espace. », or the sentences without a name for an unknown network.
 */
export function formatConnectionNotice(network?: string): string {
  return `${formatSimulatedNotice(network)} ${CONNECT_TEXTS.simulatedAccount}`;
}
