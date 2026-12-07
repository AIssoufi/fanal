import type { CalloutTone } from '@fanal/ui';

import type { GoogleSignInError } from '../types';
import { AUTH_MESSAGES } from './messages';

/** Texts of the sign-in with Google, above the form of the sign-in page. */
export const GOOGLE_TEXTS = {
  /** Login and MobileLogin mockups. */
  button: 'Continuer avec Google',
  /** Not in the mockups: the label of the button while the API prepares the page of Google. */
  starting: 'Connexion avec Google…',
  /** Login and MobileLogin mockups: the mark of Google in its circle, before the label. */
  mark: 'G',
  /** Login and MobileLogin mockups: between the button and the form, hidden from screen readers. */
  separator: 'ou avec votre e-mail',
} as const;

/** What shows under « Continuer avec Google » when the sign-in failed. */
export interface GoogleErrorCallout {
  /** Message, not in the mockups. */
  message: string;
  /** `neutral` for a choice of the user or a state to wait out, `danger` for a failure. */
  tone: CalloutTone;
}

/**
 * Message and tone under « Continuer avec Google », by the reason of the failure. None of them is
 * in the mockups.
 */
export const GOOGLE_ERROR_CALLOUTS: Readonly<Record<GoogleSignInError, GoogleErrorCallout>> = {
  refus: { message: 'Connexion avec Google annulée.', tone: 'neutral' },
  expire: {
    message: 'La connexion avec Google a pris trop de temps. Réessayez.',
    tone: 'danger',
  },
  'compte-inconnu': {
    message:
      'Aucun compte Fanal n’utilise cette adresse Google. Créez d’abord un compte avec cette adresse.',
    tone: 'danger',
  },
  'sans-espace': { message: AUTH_MESSAGES.noWorkspace, tone: 'danger' },
  indisponible: {
    message:
      'La connexion avec Google n’est pas disponible pour le moment. Connectez-vous avec votre e-mail.',
    tone: 'neutral',
  },
  erreur: { message: 'La connexion avec Google a échoué. Réessayez.', tone: 'danger' },
  unreachable: { message: AUTH_MESSAGES.serverUnreachable, tone: 'danger' },
};
