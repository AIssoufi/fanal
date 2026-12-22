import { GOOGLE_ERROR_CALLOUTS } from '../constants/google';
import type { GoogleErrorCallout } from '../constants/google';
import type { GoogleSignInError } from '../types';

/** Texts of the session expired dialog, from the SessionExpired mockup. */
export const SESSION_EXPIRED_TEXTS = {
  title: 'Votre session a expiré',
  description:
    'Par sécurité, Fanal vous déconnecte après une longue inactivité. Saisissez votre mot de ' +
    'passe pour reprendre là où vous en étiez\u00a0: le texte en cours est conservé.',
  /** For an account without a password, from the decision of 9 December 2026 on #147. */
  googleDescription:
    'Par sécurité, Fanal vous déconnecte après une longue inactivité. Reconnectez-vous avec ' +
    'Google pour reprendre là où vous en étiez\u00a0: le texte en cours est conservé.',
  accountLabel: 'Compte',
  passwordLabel: 'Mot de passe',
  changeAccount: 'Changer de compte',
  reconnect: 'Se reconnecter',
} as const;

/**
 * Key of the form of an account with a password: the two forms take different keys, so that
 * React builds the fields of each anew rather than turn the uncontrolled address of one into the
 * controlled address of the other.
 */
export const PASSWORD_FORM_KEY = 'password';

/** Key of the form of an account without a password, which signs in again with Google. */
export const GOOGLE_FORM_KEY = 'google';

/**
 * Message and tone under the « Compte » block when Google does not start, by the reason of the
 * failure: those of the sign-in page, except `indisponible`, whose text tells an account without a
 * password to try again rather than sign in with its e-mail (designer's decision on #168).
 */
export const SESSION_EXPIRED_GOOGLE_CALLOUTS: Readonly<
  Record<GoogleSignInError, GoogleErrorCallout>
> = {
  ...GOOGLE_ERROR_CALLOUTS,
  indisponible: {
    message:
      'La connexion avec Google n’est pas disponible pour le moment. Réessayez dans quelques minutes\u00a0: le texte en cours reste conservé.',
    tone: 'neutral',
  },
};
