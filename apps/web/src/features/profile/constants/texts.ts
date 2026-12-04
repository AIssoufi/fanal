/** Texts of the Profile mockup, word for word, but the start of the session line. */
export const PROFILE_TEXTS = {
  /** Small line above the title of the page. */
  eyebrow: 'Compte',
  /** Button of the header, which saves the "Informations" card. */
  save: 'Enregistrer',
  /** Status next to the button once the "Informations" card is saved. */
  saved: 'Modifications enregistrées',
  /** Title of the card of the name, the address and the time zone. */
  informationTitle: 'Informations',
  /** Label of the name. */
  nameLabel: 'Prénom et nom',
  /** Label of the address. */
  emailLabel: 'Adresse e-mail',
  /** Label of the menu of the time zones. */
  timeZoneLabel: 'Fuseau horaire',
  /** Title of the card of the password. */
  passwordTitle: 'Mot de passe',
  /** Start of the line that tells when the password last changed, before "il y a 3 mois". */
  passwordAgeStart: 'Modifié pour la dernière fois',
  /** Line of the password once changed on this page. */
  passwordJustChanged: 'Mot de passe mis à jour à l’instant.',
  /** Button that opens the form of a new password. */
  editPassword: 'Modifier le mot de passe',
  /** Label of the current password. */
  currentPasswordLabel: 'Mot de passe actuel',
  /** Label of the new password. */
  newPasswordLabel: 'Nouveau mot de passe',
  /** Hint under the new password. */
  newPasswordHint: '8 caractères minimum, dont un chiffre et une majuscule',
  /** Button that saves the new password. */
  updatePassword: 'Mettre à jour',
  /** Button that closes the form of a new password. */
  cancel: 'Annuler',
  /** Title of the card of the session. */
  sessionTitle: 'Session',
  /**
   * Start of the line of the session, before its date. Not the "Connectée sur cet ordinateur" of
   * the mockup, which tells a gender the app does not know: approved by Adam.
   */
  sessionStart: 'Session ouverte sur cet ordinateur depuis le',
} as const;
