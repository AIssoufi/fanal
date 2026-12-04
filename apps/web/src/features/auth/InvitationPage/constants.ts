/**
 * Texts of the page of the link of an invitation, which follows the structure of the Signup
 * mockup. No mockup shows this page: the texts marked "Not in the mockups" await Adam's approval.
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
  yourRole: 'Votre rôle dans l’équipe :',
  /** Signup mockup. */
  emailLabel: 'E-mail professionnel',
  /** Signup mockup. */
  nameLabel: 'Prénom et nom',
  /** Signup and Login mockups. */
  passwordLabel: 'Mot de passe',
  /** Signup mockup. */
  terms: 'J’accepte les conditions d’utilisation et la politique de confidentialité.',
  /** Signup mockup: the button of an address without an account. */
  createAccount: 'Créer mon compte',
  /** Login mockup: the button of the address of an account. */
  logIn: 'Se connecter',
  /** Login mockup. */
  forgotPassword: 'Mot de passe oublié ?',
  /** Not in the mockups: title of a link that no longer works. */
  invalidTitle: 'Ce lien d’invitation ne fonctionne plus',
  /** Not in the mockups: what to do with a link that no longer works. */
  invalidDescription:
    'Il a expiré, a déjà servi ou une invitation plus récente l’a remplacé. Demandez-en une nouvelle à un administrateur de l’équipe.',
  /** ForgotPassword mockup. */
  backToLogin: 'Retour à la connexion',
} as const;

/** Title of the tab of the page, as "Fanal, créer un compte" for the sign-up. */
export const INVITATION_DOCUMENT_TITLE = 'Fanal, invitation';
