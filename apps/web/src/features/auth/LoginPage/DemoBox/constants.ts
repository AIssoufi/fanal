import type { CalloutTone } from '@fanal/ui';

import type { DemoError } from '../../types';

/** Texts of the box "Découvrir sans compte", from the Login mockup and the DemoAccess mockup. */
export const DEMO_BOX_TEXTS = {
  title: 'Découvrir sans compte',
  description:
    'Entrez dans l’espace Maison Lumen avec le compte de démonstration. Il est partagé entre les visiteurs et revient à zéro chaque nuit.',
  open: 'Essayer la démo',
  opening: 'Ouverture de la démo…',
} as const;

/** What the box shows under its button when the demo did not open. */
interface DemoErrorCallout {
  /** Message of the DemoAccess mockup. */
  message: string;
  /** `neutral` for a state to wait out, `danger` for a failure. */
  tone: CalloutTone;
}

/**
 * Message and tone under "Essayer la démo", by the reason of the failure, from the DemoAccess
 * mockup: a grey status for a demo without data, a red alert otherwise.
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
