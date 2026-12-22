import type { Role } from '../../../api/types';

/**
 * Texts of the page of the link of an invitation, from the Invitation mockup; the texts marked
 * "Not in the mockups" await Adam's approval.
 */
export const INVITATION_TEXTS = {
  /** Not in the mockups: start of the title, before the name of the workspace. */
  joinPrefix: 'Rejoindre',
  /** Not in the mockups: the title when the workspace has no name. */
  joinTeam: 'Rejoindre l’équipe',
  /** Not in the mockups: after the name of the admin who invites, before the role. */
  invitesYouAs: 'vous invite avec le rôle',
  /** Not in the mockups: after the name of the admin who invites, when the role is unknown. */
  invitesYou: 'vous invite.',
  /** Not in the mockups: before the role, once the account of the admin is gone. */
  yourRole: 'Votre rôle dans l’équipe\u00a0:',
  /** Invitation mockup: the label of the address of the invitation, read only. */
  emailLabel: 'Adresse e-mail',
  /** Invitation mockup: the help under the address. */
  emailHint: 'L’invitation est liée à cette adresse.',
  /** Invitation mockup: before the name of the admin who invites, in the summary. */
  invitationFrom: 'Invitation de',
  /** Invitation mockup: before the role, in the summary. */
  roleLabel: 'Rôle\u00a0:',
  /** Invitation mockup: above the password of an address that has an account. */
  accountNotice:
    'Vous avez déjà un compte Fanal avec cette adresse. Saisissez son mot de passe pour rejoindre l’espace.',
  /** Signup mockup. */
  nameLabel: 'Prénom et nom',
  /** Signup and Login mockups. */
  passwordLabel: 'Mot de passe',
  /** Signup mockup: the button of an address without an account. */
  createAccount: 'Créer mon compte',
  /** Invitation mockup: that button while the account is created. */
  creatingAccount: 'Création du compte…',
  /** Invitation mockup: the button of the address of an account. */
  logIn: 'Se connecter et rejoindre',
  /** Not in the mockups: that button while the account signs in and joins. */
  loggingIn: 'Connexion…',
  /** Login mockup. */
  forgotPassword: 'Mot de passe oublié\u00a0?',
  /** Not in the mockups: title of a link that no longer works. */
  invalidTitle: 'Ce lien d’invitation ne fonctionne plus',
  /** Not in the mockups: what to do with a link that no longer works. */
  invalidDescription:
    'Il a expiré, a déjà servi ou une invitation plus récente l’a remplacé. Demandez-en une nouvelle à un administrateur de l’équipe.',
  /** ForgotPassword mockup. */
  backToLogin: 'Retour à la connexion',
  /** Invitation mockup: start of the line under the card, before the last day of the link. */
  validUntil: 'Ce lien reste valable jusqu’au',
  /** Invitation mockup: end of the line under the card. */
  notYou: 'Ce n’est pas vous\u00a0? Ignorez simplement cette invitation.',
  /** Invitation mockup: what screen readers read while the invitation loads. */
  loading: 'Lecture de l’invitation…',
  /** Invitation mockup: title of an invitation that the API did not answer. */
  loadErrorTitle: 'Impossible d’ouvrir l’invitation',
  /** Invitation mockup: what to do then. */
  loadErrorText:
    'Fanal ne répond pas pour le moment. Votre lien reste valable\u00a0: réessayez dans un instant.',
  /** Invitation mockup: the button that reads the invitation again. */
  retry: 'Réessayer',
  /** Invitation mockup: the way out of an account that is a member already. */
  goToLogin: 'Aller à la connexion',
  /** Invitation mockup: start of what to do with an account of another workspace. */
  elsewhereAsk: 'Fanal ne permet qu’un espace par compte. Demandez à',
  /** Invitation mockup: end of that sentence, after the name of the admin who invites. */
  elsewhereEnd: 'd’inviter une autre adresse.',
  /** Not in the mockups: that sentence once the account of the admin is gone. */
  elsewhereWithoutName:
    'Fanal ne permet qu’un espace par compte. Demandez une invitation pour une autre adresse.',
  /**
   * Invitation mockup: start of the title of the welcome toast, before the name of the workspace.
   * The toast names no member (decision 2.1.2 of `docs/maquettes/decisions-6-decembre.md`).
   */
  welcome: 'Bienvenue dans',
  /** Decision 2.1.2: that title when the workspace has no name. */
  welcomeWithoutName: 'Bienvenue',
  /** Invitation mockup: start of the message of the welcome toast. */
  joined: 'Vous avez rejoint',
  /** Invitation mockup: the workspace of that message, named in the title. */
  space: 'l’espace',
  /** Decision 2.1.2: the workspace of that message when it has no name. */
  team: 'l’équipe',
  /** Invitation mockup: before the role, in the welcome toast. */
  withRole: 'avec le rôle',
} as const;

/**
 * What each role allows, in the summary of the Invitation mockup, by role, with or without a
 * review of the posts. The mockup has the sentence of an editor whose posts go through a review;
 * the admin and the editor without review take those of `docs/maquettes/decisions-6-decembre.md`
 * (« Équipe et invitation »), and the viewer keeps the sentence the design validated as coded.
 */
export const ROLE_SUMMARIES: Readonly<Record<Role, string>> & { reviewedEditor: string } = {
  admin: 'Vous gérez l’équipe et les comptes, et validez les publications avant leur envoi.',
  editor: 'Vous écrivez et programmez des publications.',
  reviewedEditor:
    'Vous écrivez et programmez des publications. Un administrateur les relit avant leur envoi.',
  viewer: 'Vous consultez le calendrier et les statistiques, sans rien modifier.',
};

/** Format of the last day of a link, « samedi 12 décembre », on the clock of the browser. */
export const VALID_UNTIL_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
};

/** Format of that day in another year than the current one, « vendredi 1er janvier 2027 ». */
export const VALID_UNTIL_YEAR_FORMAT: Intl.DateTimeFormatOptions = {
  ...VALID_UNTIL_FORMAT,
  year: 'numeric',
};

/** Title of the tab of the page, as "Fanal, créer un compte" for the sign-up. */
export const INVITATION_DOCUMENT_TITLE = 'Fanal, invitation';
