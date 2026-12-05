import { isNetwork, NETWORKS } from '@fanal/ui';

import { CONNECT_TEXTS } from '../constants/texts';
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
 * Writes the notice of the window of the network that is about to open.
 *
 * @param network Network of the account.
 * @returns Such as « Une fenêtre LinkedIn va s’ouvrir. Connectez-vous… », or the sentence without
 *   a name for an unknown network.
 */
export function formatWindowNotice(network?: string): string {
  const parts = isNetwork(network)
    ? [CONNECT_TEXTS.windowStart, NETWORKS[network].name, CONNECT_TEXTS.windowEnd]
    : [CONNECT_TEXTS.windowStart, CONNECT_TEXTS.windowEnd];
  return parts.join(' ');
}

/**
 * Names the button that sends the browser to the network.
 *
 * @param network Network of the account.
 * @returns Such as « Continuer vers LinkedIn », or « Continuer » for an unknown network.
 */
export function formatContinueTo(network?: string): string {
  if (!isNetwork(network)) {
    return CONNECT_TEXTS.next;
  }
  return `${CONNECT_TEXTS.continueTo} ${NETWORKS[network].name}`;
}
