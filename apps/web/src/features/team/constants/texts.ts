import type { Role } from '../../../api/types';

/** Texts of the "Équipe" section of the Accounts mockup. */
export const TEAM_TEXTS = {
  title: 'Équipe',
  description: 'Qui peut écrire, programmer et valider',
  invite: 'Inviter un membre',
  reviewRequired: 'Validation requise avant publication',
  noReview: 'Publie sans validation',
  /** Message of a review that the API did not change; that of the Drafts screen. */
  reviewFailed: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
  retry: 'Réessayer',
} as const;

/**
 * Names of the roles, those of the InviteMember mockup. The Accounts mockup writes
 * "Administratrice" for Camille Roux: the API knows no gender, so every admin is "Administrateur".
 */
export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  admin: 'Administrateur',
  editor: 'Rédacteur',
  viewer: 'Lecteur',
};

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
  memberElsewhere: 'Cette adresse a déjà un compte dans un autre espace de travail.',
  failed: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
} as const;
