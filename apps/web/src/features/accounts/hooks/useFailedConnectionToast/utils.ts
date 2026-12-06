import { isNetwork, NETWORKS } from '@fanal/ui';

import type { Network } from '../../../../api/types';
import type { ConnectionFailure } from '../../../../router/types';
import { FAILURE_MESSAGES, REFUSAL_TEXTS } from '../../constants/texts';

/** Parameters of {@link getFailureMessage}. */
export interface GetFailureMessageParams {
  /** Reason of the failure in the address. */
  failure: ConnectionFailure;
  /** Network that answered with the error, when the address names it. */
  network?: Network;
}

/**
 * Writes why a connection failed: a refusal names the network that refused, when it is known.
 *
 * @returns « Connexion annulée : LinkedIn n’a pas autorisé Fanal. », or the message of the reason.
 * @example
 * getFailureMessage({ failure: 'refus', network: 'linkedin' });
 * // 'Connexion annulée : LinkedIn n’a pas autorisé Fanal.'
 */
export function getFailureMessage({ failure, network }: GetFailureMessageParams): string {
  const isNamedRefusal = failure === 'refus' && isNetwork(network);
  if (!isNamedRefusal) {
    return FAILURE_MESSAGES[failure];
  }
  return `${REFUSAL_TEXTS.start} ${NETWORKS[network].name} ${REFUSAL_TEXTS.end}`;
}
