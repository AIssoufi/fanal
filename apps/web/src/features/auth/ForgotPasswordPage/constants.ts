/** Texts of the password reset page, from the ForgotPassword mockup. */
export const FORGOT_PASSWORD_TEXTS = {
  requestDescription:
    'Indiquez l’adresse de votre compte. Nous vous envoyons un lien pour choisir un nouveau mot ' +
    'de passe.',
  emailLabel: 'Adresse e-mail',
  send: 'Envoyer le lien',
  sentTitle: 'Vérifiez votre boîte mail',
  /** Start of the text of the sent link, before the address. */
  sentBefore: 'Si un compte existe pour',
  /** End of the text of the sent link, after the address. */
  sentAfter:
    ', un lien vient d’être envoyé. Il reste valable une heure. Pensez à regarder dans les ' +
    'courriers indésirables.',
  resend: 'Renvoyer le lien',
  resent: 'Lien renvoyé',
  resetTitle: 'Nouveau mot de passe',
  /** Start of the line that names the account of the link, before its address. */
  accountOf: 'Pour le compte',
  newPasswordLabel: 'Nouveau mot de passe',
  passwordRule: '8 caractères minimum, dont un chiffre et une majuscule',
  confirmationLabel: 'Confirmer le mot de passe',
  save: 'Enregistrer le mot de passe',
  doneTitle: 'Mot de passe modifié',
  doneDescription:
    'Vous pouvez vous connecter avec votre nouveau mot de passe. Les autres appareils connectés ' +
    'ont été déconnectés.',
  logIn: 'Se connecter',
  backToLogin: 'Retour à la connexion',
} as const;
