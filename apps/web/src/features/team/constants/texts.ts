import type { Role } from '../../../api/types';
import type { ReviewCell } from '../types';

/** Texts of the "Équipe" section of the Accounts mockup. */
export const TEAM_TEXTS = {
  title: 'Équipe',
  description: 'Qui peut écrire, programmer et valider',
  invite: 'Inviter un membre',
  reviewRequired: 'Validation requise avant publication',
  noReview: 'Publie sans validation',
  /** Line of a viewer, from the TeamRoles mockup. */
  readOnly: 'Lit les publications, sans en créer',
  /** After the name of the signed-in user, from the TeamRoles mockup. */
  self: '(vous)',
  /** Message of a review that the API did not change; that of the Drafts screen. */
  reviewFailed: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
  retry: 'Réessayer',
  /** Above the team in the demo, from the DemoRoles mockup. */
  demoLocked:
    'Compte de démonstration partagé\u00a0: les rôles ne se changent pas, et aucun membre ne peut être ajouté ni retiré.',
} as const;

/** Line of each review cell that reads as a text; the box and an unknown role have none. */
export const REVIEW_LINES: Readonly<Partial<Record<ReviewCell, string>>> = {
  required: TEAM_TEXTS.reviewRequired,
  free: TEAM_TEXTS.noReview,
  reader: TEAM_TEXTS.readOnly,
};

/** Texts of the change of a role, from the TeamRoles and MobileTeamRoles mockups. */
export const ROLE_CHANGE_TEXTS = {
  /** Start of the label of a role menu, before the name of the member: « Rôle de Hugo Martin ». */
  labelPrefix: 'Rôle de',
  /** Hint under the pill of the only admin, on their own row. */
  soleAdmin: 'Seul administrateur de l’espace. Nommez-en un autre avant de changer votre rôle.',
  /** Between the name and the new role of a member, in the toast of a change. */
  changedMiddle: 'est maintenant',
  /** End of the toast of a change. */
  changedEnd: 'Un e-mail l’en informe.',
  /**
   * Toast of the change of their own role by an admin, before the new role: « Vous êtes maintenant
   * rédacteur. » (TeamRoles mockup and decision of the designer of 6 December 2026).
   */
  selfChanged: 'Vous êtes maintenant',
  /** Start of the toast of a change that failed, before the name of the member. */
  failedStart: 'Le rôle de',
  /** End of the toast of a change that failed. */
  failedEnd: 'n’a pas pu être changé.',
  /** Under the row of an admin that the API kept, 409 `last-admin`. */
  lastAdmin:
    'L’espace doit garder au moins un administrateur. Nommez-en un autre avant de changer ce rôle.',
  /** Title of the confirmation that an admin gives before leaving their role. */
  demotionTitle: 'Ne plus être administrateur\u00a0?',
  /** Start of the text of the confirmation, before the new role. */
  demotionStart: 'Vous deviendrez',
  /** End of the text of the confirmation. */
  demotionEnd:
    'Vous ne pourrez plus inviter de membres, changer les rôles ni valider les publications. Seul un autre administrateur pourra vous rendre ce rôle.',
  /** Keeps the role. */
  cancel: 'Annuler',
  /** Start of the button that confirms, before the new role: « Devenir rédacteur ». */
  becomePrefix: 'Devenir',
} as const;

/** Texts of the team of an admin alone, from the TeamRoles mockup. */
export const ALONE_TEXTS = {
  title: 'Vous êtes seul dans l’équipe',
  description: 'Invitez les personnes qui écrivent ou valident les publications avec vous.',
} as const;

/** What each role allows, as the InviteMember mockup tells it. */
export const ROLE_DESCRIPTIONS: Readonly<Record<Role, string>> = {
  admin: 'Gère les comptes, l’équipe et publie sans validation.',
  editor: 'Écrit et programme des publications sur tous les comptes.',
  viewer: 'Consulte le calendrier et les statistiques, sans rien modifier.',
};

/** Start of the line that names the workspace, above the title of the page and of the dialog. */
export const WORKSPACE_LABEL_PREFIX = 'Espace de travail';

/** Texts of the "Inviter un membre" dialog of the InviteMember mockup. */
export const INVITE_TEXTS = {
  title: 'Inviter un membre',
  sentTitle: 'C’est envoyé',
  email: 'Adresse e-mail',
  emailPlaceholder: 'prenom@maisonlumen.fr',
  role: 'Rôle',
  review: 'Faire valider ses publications avant envoi',
  cancel: 'Annuler',
  send: 'Envoyer l’invitation',
  again: 'Inviter quelqu’un d’autre',
  done: 'Terminer',
  sentToPrefix: 'Invitation envoyée à',
  /** End of the text of the sent step, after the role. */
  sentDetails:
    'Le lien d’invitation reste valable 7 jours. Le nouveau membre apparaîtra dans l’équipe dès qu’il l’aura accepté.',
} as const;

/**
 * Messages of an invitation that did not leave. The incomplete address is the mockup's; the two
 * conflicts are absent from the mockups; the failure is the message of the Drafts screen.
 */
export const INVITE_ISSUE_MESSAGES = {
  invalidEmail: 'Saisissez une adresse e-mail complète, par exemple lea@maisonlumen.fr.',
  alreadyMember: 'Cette personne fait déjà partie de l’équipe.',
  memberElsewhere:
    'Cette adresse a déjà un compte dans un autre espace de travail. Fanal ne permet qu’un espace par compte.',
  failed: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
} as const;
