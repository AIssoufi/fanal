import type { CalloutTone } from '@fanal/ui';

import type { DemoError } from '../types';

/**
 * Label of a button that opens the demo while the session opens, from the DemoAccess mockup:
 * « Essayer la démo » of the sign-in page, « Rouvrir la démo » of the reset dialog.
 */
export const DEMO_OPENING_LABEL = 'Ouverture de la démo…';

/** What shows under a button that opens the demo when the demo did not open. */
export interface DemoErrorCallout {
  /** Message of the DemoAccess mockup. */
  message: string;
  /** `neutral` for a state to wait out, `danger` for a failure. */
  tone: CalloutTone;
}

/**
 * Message and tone under a button that opens the demo, by the reason of the failure, from the
 * DemoAccess mockup: a grey status for a demo without data, a red alert otherwise.
 */
export const DEMO_ERROR_CALLOUTS: Readonly<Record<DemoError, DemoErrorCallout>> = {
  unavailable: {
    message: 'La démo n’est pas prête pour le moment. Réessayez dans quelques minutes.',
    tone: 'neutral',
  },
  tooMany: {
    message: 'Trop de démos ouvertes depuis cette connexion. Réessayez dans une heure.',
    tone: 'danger',
  },
  failed: {
    message: 'La démo ne répond pas pour le moment. Réessayez dans un instant.',
    tone: 'danger',
  },
};
