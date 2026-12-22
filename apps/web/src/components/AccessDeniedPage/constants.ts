/**
 * Texts of the access denied screen, from the AccessDenied mockup, and those validated in
 * `docs/maquettes/textes.md`. The texts marked "Not in the mockups" await Adam's approval.
 */
export const ACCESS_DENIED_TEXTS = {
  /** AccessDenied mockup. */
  title: 'Vous avez un accès en lecture',
  /** AccessDenied mockup: start of the text, before the name of the workspace. */
  descriptionStart: 'Votre rôle de lecteur dans l’espace',
  /** Not in the mockups: start of the text when the session tells no workspace name. */
  descriptionWithoutWorkspace: 'Votre rôle de lecteur',
  /** AccessDenied mockup: end of the text, after the name of the workspace. */
  descriptionEnd:
    'permet de consulter le calendrier et les statistiques, mais pas de créer de publication.',
  /** AccessDenied mockup. */
  requestAccess: 'Demander l’accès rédacteur',
  /** AccessDenied mockup. */
  seeCalendar: 'Voir le calendrier',
  /** Start of the sent message, before the name of the admin: « Demande envoyée à Camille Roux. » */
  sentTo: 'Demande envoyée à',
  /** The sent message when the API names no admin. */
  sentWithoutName: 'Demande envoyée.',
  /**
   * End of the sent message. The mockup writes « dès qu’elle aura répondu », which tells the
   * gender of the admin.
   */
  replyByEmail: 'Vous recevrez un e-mail dès sa réponse.',
  /** An admin or an editor, whose session predates their new role. */
  accessNotNeeded:
    'Votre rôle vous permet déjà de créer des publications\u00a0: rechargez la page.',
  /** A workspace whose admins' accounts are all gone. */
  noAdmin:
    'Votre espace de travail n’a plus d’administrateur pour recevoir la demande. Écrivez à fanal@issoufi.fr.',
  /** The fourth request of a day: « Vous avez déjà envoyé 3 demandes aujourd’hui. … ». */
  tooManyRequestsStart: 'Vous avez déjà envoyé',
  tooManyRequestsEnd: 'demandes aujourd’hui. Réessayez demain.',
  /** Message of the drafts and the team screen, for a server that does not answer. */
  failed: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
} as const;

/** Title of the tab, as the `<title>` of the AccessDenied mockup. */
export const ACCESS_DENIED_DOCUMENT_TITLE = 'Fanal, accès refusé';

/**
 * Widest the card grows, as in the AccessDenied mockup: no size token is this wide, so the value
 * is a named constant, as the widths of the dialogs.
 */
export const ACCESS_DENIED_CARD_MAX_WIDTH = '520px';

/** Problem codes of `POST /access-requests` that the screen tells apart. */
export const ACCESS_REQUEST_PROBLEM_CODES = {
  accessNotNeeded: 'access-not-needed',
  noAdmin: 'no-admin',
} as const;

/** Status of a request refused for too many attempts. */
export const TOO_MANY_REQUESTS_STATUS = 429;

/**
 * Requests of the editor role that a member may send in a day, as the API counts them
 * (`ACCESS_REQUEST_BY_USER` in `apps/api/src/fanal/domain/attempts.py`).
 */
export const ACCESS_REQUESTS_PER_DAY = 3;
