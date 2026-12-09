/** Texts of the session expired dialog, from the SessionExpired mockup. */
export const SESSION_EXPIRED_TEXTS = {
  title: 'Votre session a expiré',
  description:
    'Par sécurité, Fanal vous déconnecte après une longue inactivité. Saisissez votre mot de ' +
    'passe pour reprendre là où vous en étiez : le texte en cours est conservé.',
  /** For an account without a password, from the decision of 9 December 2026 on #147. */
  googleDescription:
    'Par sécurité, Fanal vous déconnecte après une longue inactivité. Reconnectez-vous avec ' +
    'Google pour reprendre là où vous en étiez : le texte en cours est conservé.',
  accountLabel: 'Compte',
  passwordLabel: 'Mot de passe',
  changeAccount: 'Changer de compte',
  reconnect: 'Se reconnecter',
} as const;
