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
  /**
   * Line of the card of an account without a password, created with Google, in place of when the
   * password last changed: decision on #148, word for word.
   */
  googlePasswordInfo:
    'Vous vous connectez avec Google. Ajoutez un mot de passe pour pouvoir aussi vous connecter avec votre e-mail.',
  /** Button that opens the form of the first password of an account without one. */
  choosePassword: 'Choisir un mot de passe',
  /**
   * Button that saves the first password of an account without one. Not the "Enregistrer" of the
   * header, which saves the "Informations" card: decision on #178, word for word.
   */
  savePassword: 'Enregistrer le mot de passe',
  /** Line of the card once an account without a password chose one on this page. */
  passwordJustSaved: 'Mot de passe enregistré à l’instant.',
  /** Title of the card of the session. */
  sessionTitle: 'Session',
  /**
   * Start of the line of the session, before its date. Not the "Connectée sur cet ordinateur" of
   * the mockup, which tells a gender the app does not know: approved by Adam.
   */
  sessionStart: 'Session ouverte sur cet ordinateur depuis le',
} as const;

/** Texts of the profile of Visiteur Démo, word for word from the DemoProfile and MobileDemo mockups. */
export const DEMO_PROFILE_TEXTS = {
  /** Line next to the initials, in place of a photo. */
  noPhoto: 'Le compte de démonstration n’a pas de photo.',
  /** Hint under the address, which the demo account cannot change. */
  emailLocked: 'Compte de démonstration partagé\u00a0: l’adresse ne se change pas.',
  /** Title of the card of the notifications. */
  notificationsTitle: 'Notifications par e-mail',
  /** Sentence of the card of the notifications. */
  notifications:
    'Aucun e-mail ne part depuis la démo\u00a0: les adresses de Maison Lumen sont fictives.',
  /** Title of the card of the role of the visitor. */
  accessTitle: 'Votre accès à la démo',
  /** What the visitor may do, under their role. */
  access:
    'Vous pouvez écrire, programmer et publier. Rien ne part vraiment sur les réseaux\u00a0: Fanal simule chaque envoi et ses statistiques.',
  /** Sentence of the card of the password, on a tablet or a desktop. */
  noPassword:
    'Le compte de démonstration n’a pas de mot de passe à changer\u00a0: il s’ouvre depuis «\u00a0Essayer la démo\u00a0», sur la page de connexion.',
  /** Shorter sentence of the card of the password, on a phone (MobileDemo mockup). */
  noPasswordCompact:
    'Pas de mot de passe à changer\u00a0: le compte s’ouvre depuis «\u00a0Essayer la démo\u00a0».',
  /** Start of the line of the session, before the hour it opened: « Dans la démo depuis 14 h 32 ». */
  sessionStart: 'Dans la démo depuis',
  /** End of the line of the session. */
  sessionEnd: 'La remise à zéro de cette nuit fermera la session.',
} as const;
