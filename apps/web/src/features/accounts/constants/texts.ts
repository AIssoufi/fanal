import type { Network } from '../../../api/types';
import type { ConnectionFailure } from '../../../router/types';

/** Separator of the network and the handle of an account, as in the mockups: « TikTok · @lumen.atelier ». */
export const META_SEPARATOR = ' · ';

/** Texts of the connected accounts of the Accounts mockup. */
export const ACCOUNTS_TEXTS = {
  title: 'Comptes connectés',
  connect: 'Connecter un compte',
  add: 'Ajouter un compte',
  addNetworks: 'Facebook, LinkedIn, YouTube, TikTok ou X',
  connected: 'Connecté',
  /** Absent from the mockups, which tell an expiry to come. */
  expired: 'Connexion expirée',
  /** Start of the state of an account that expires soon: « Connexion expire dans 5 jours ». */
  expiresSoon: 'Connexion expire',
  /** Start of the state of an account that expires tomorrow or today (`textes.md`). */
  expiresClose: 'La connexion expire',
  reconnect: 'Reconnecter',
  publishedIn: 'Publiées en',
  scheduled: 'Programmées',
  settings: 'Paramètres',
  account: 'compte',
  accounts: 'comptes',
  /** « 1 compte connecté », validated in `docs/maquettes/textes.md`. */
  connectedOne: 'connecté',
  /** « 3 comptes connectés », which replaces « tous à jour » of the Accounts mockup. */
  connectedMany: 'connectés',
  toReconnect: 'à reconnecter',
  /** No account in the workspace, validated in `docs/maquettes/textes.md`. */
  none: 'Aucun compte connecté',
  failed: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
  retry: 'Réessayer',
  /** Above the accounts in the demo, from the DemoRoles mockup. */
  demoLocked: 'Compte de démonstration partagé\u00a0: les réseaux connectés ne se changent pas.',
} as const;

/**
 * Tells that a connection is simulated, in the ConnectAccount and Reconnect dialogs: « La connexion
 * à LinkedIn est simulée : … ».
 */
export const SIMULATED_TEXTS = {
  start: 'La connexion',
  to: 'à',
  end: 'est simulée\u00a0: rien n’est envoyé au réseau et aucun mot de passe n’est demandé.',
} as const;

/** Texts of the ConnectAccount dialog. */
export const CONNECT_TEXTS = {
  title: 'Connecter un compte',
  authorizeTitle: 'Autoriser Fanal',
  doneTitle: 'C’est fait',
  step: 'ÉTAPE',
  of: 'SUR',
  done: 'TERMINÉ',
  choose: 'Choisissez le réseau du compte à ajouter à l’espace',
  /** Name of the workspace when the session does not give one: the sentence still reads. */
  yourWorkspace: 'de travail',
  simulatedAccount: 'Fanal ajoute un compte simulé au nom de l’espace.',
  can: 'Fanal pourra',
  cannot: 'Fanal ne pourra pas',
  cancel: 'Annuler',
  next: 'Continuer',
  connect: 'Connecter le compte',
  back: 'Retour',
  backToAccounts: 'Retour aux comptes',
  compose: 'Créer une publication',
  /** « Compte LinkedIn connecté », validated in `textes.md`; the mockup writes « ajouté ». */
  added: 'connecté',
  accountOf: 'Compte',
  /** Absent from the mockup without a network: the account is gone meanwhile. */
  addedAlone: 'Compte connecté',
  /** The singular of the mockup's text, which tells several accounts added. */
  doneDescription:
    'Il apparaît maintenant dans la liste des comptes et dans le choix des comptes lors d’une nouvelle publication.',
} as const;

/** What Fanal may and may not do on the account, as the authorization step lists it. */
export const PERMISSIONS = {
  granted: [
    'Publier et programmer des publications en votre nom',
    'Lire les statistiques de vos publications',
  ],
  refused: [
    'Lire vos messages privés',
    'Modifier votre mot de passe ou vos informations de profil',
  ],
} as const;

/** Kind of account that each network offers, under its name in the choice of the network. */
export const NETWORK_KINDS: Readonly<Record<Network, string>> = {
  facebook: 'Page',
  linkedin: 'Page entreprise ou profil',
  youtube: 'Chaîne',
  tiktok: 'Compte professionnel',
  x: 'Compte',
};

/**
 * Messages of a connection that failed, by the reason that the API gives, validated in
 * `docs/maquettes/textes.md`. A refusal names its network when the API gives it.
 */
export const FAILURE_MESSAGES: Readonly<Record<ConnectionFailure, string>> = {
  refus: 'Connexion annulée\u00a0: le réseau n’a pas autorisé Fanal.',
  expire:
    'La connexion a pris trop de temps. Recommencez depuis «\u00a0Connecter un compte\u00a0».',
  erreur: 'Le compte n’a pas pu être connecté. Réessayez.',
};

/** Refusal of a known network: « Connexion annulée : LinkedIn n’a pas autorisé Fanal. ». */
export const REFUSAL_TEXTS = {
  start: 'Connexion annulée\u00a0:',
  end: 'n’a pas autorisé Fanal.',
} as const;

/** When the token of an account ends, after « Connexion expire » or « Expire ». */
export const EXPIRY_TEXTS = {
  in: 'dans',
  days: 'jours',
  /** Absent from the mockups, which show an end in 5 days. */
  tomorrow: 'demain',
  /** Absent from the mockups, which show an end in 5 days. */
  today: 'aujourd’hui',
  /** Start of the state of the account in the Reconnect dialog: « Expire dans 5 jours ». */
  expires: 'Expire',
} as const;

/** Texts of the Reconnect dialog. */
export const RECONNECT_TEXTS = {
  /** Start of the title, before the network: « Reconnecter TikTok ». */
  title: 'Reconnecter',
  /** Absent from the mockup: the title without a known network. */
  titleAlone: 'Reconnecter le compte',
  doneTitle: 'Compte reconnecté',
  renew: 'Renouveler la connexion',
  /** Absent from the mockup: the network of the sentence when it is not known. */
  theNetwork: 'le réseau',
  /** Start of the end to come: « Sans renouvellement, la connexion s’arrêtera dans 5 jours. ». */
  stopsWithout: 'Sans renouvellement, la connexion s’arrêtera',
  /** Absent from the mockup, which tells an expiry to come. */
  stopped: 'La connexion s’est arrêtée\u00a0: Fanal ne publie plus sur ce compte.',
  affectedTitle: 'Publications concernées',
  kept: 'Vos publications et vos statistiques sont conservées. Rien n’est supprimé.',
  later: 'Plus tard',
  renewed:
    'Connexion renouvelée. Les publications programmées sur ce compte partiront normalement.',
  backToAccounts: 'Retour aux comptes',
  /** Absent from the mockups: the API refused to start the reconnection. */
  failed: 'Le compte n’a pas pu être reconnecté. Réessayez.',
} as const;

/**
 * Words of the posts that an expiry stops, in the Reconnect dialog: « 2 brouillons prévus sur ce
 * compte, le 17 et le 31 décembre, ne pourront pas être publiés si la connexion expire. ».
 */
export const AFFECTED_POSTS_TEXTS = {
  /** Only drafts, as in the mockup. */
  drafts: {
    one: 'brouillon prévu',
    other: 'brouillons prévus',
    publishedOne: 'publié',
    publishedOther: 'publiés',
  },
  /** Absent from the mockup: posts in review or scheduled among them. */
  posts: {
    one: 'publication prévue',
    other: 'publications prévues',
    publishedOne: 'publiée',
    publishedOther: 'publiées',
  },
  onAccount: 'sur ce compte',
  /** Absent from the mockup, which tells several posts. */
  cannotOne: 'ne pourra pas être',
  cannotOther: 'ne pourront pas être',
  ifExpires: 'si la connexion expire',
  /** Absent from the mockup, which tells an expiry to come. */
  untilReconnected: 'tant que le compte n’est pas reconnecté',
  the: 'le',
  /** The first day of a month, as French writes it: « le 1er janvier ». */
  firstDay: '1er',
  /** Absent from the mockup: the first of more days than it lists, « du 3 décembre ». */
  from: 'du',
  /** Absent from the mockup: the last of more days than it lists, « au 31 janvier ». */
  to: 'au',
} as const;

/** Texts of the AccountSettings dialog. */
export const ACCOUNT_SETTINGS_TEXTS = {
  nameLabel: 'Nom affiché dans Fanal',
  /**
   * Start of the hint of the name: « Visible seulement par l’équipe. Le nom de la page sur
   * Facebook ne change pas. ».
   */
  nameHintStart: 'Visible seulement par l’équipe. Le nom',
  on: 'sur',
  nameHintEnd: 'ne change pas.',
  slotsLabel: 'Créneaux habituels',
  slotsHint: 'Proposés en premier quand vous programmez sur ce compte.',
  /** Start of the name of the button that removes a slot: « Retirer le créneau 09:30 ». */
  removeSlot: 'Retirer le créneau',
  addSlot: 'Ajouter un créneau',
  /** Absent from the mockup, whose « Ajouter un créneau » adds a time of its own: the time. */
  newSlot: 'Heure du nouveau créneau',
  /**
   * End of « 12 créneaux au plus. », in place of the new slot once the account has as many
   * (`docs/maquettes/decisions-6-decembre.md`, « Comptes »).
   */
  slotsLimitEnd: 'créneaux au plus.',
  signatureLabel: 'Signature ajoutée à la fin des publications',
  signatureHint: 'Laissez vide pour ne rien ajouter.',
  review: 'Faire valider les publications des rédacteurs sur ce compte',
  saved: 'Modifications enregistrées',
  close: 'Fermer',
  save: 'Enregistrer',
} as const;

/**
 * How the hint of the name calls the account on its network: « Le nom de la page sur Facebook ».
 * Absent from the mockup, which shows a Facebook page.
 */
export const ACCOUNT_NOUNS: Readonly<Record<Network, string>> = {
  facebook: 'de la page',
  linkedin: 'du compte',
  youtube: 'de la chaîne',
  tiktok: 'du compte',
  x: 'du compte',
};

/** How the hint of the name calls an account of a network that the app does not know. */
export const DEFAULT_ACCOUNT_NOUN = 'du compte';

/** Texts of the box « Déconnecter ce compte », at the bottom of the AccountSettings dialog. */
export const DISCONNECT_ACCOUNT_TEXTS = {
  title: 'Déconnecter ce compte',
  /** Start of the warning: « Fanal ne pourra plus publier sur cette page. » */
  warningStart: 'Fanal ne pourra plus publier sur',
  disconnect: 'Déconnecter',
  /** The mockup tells six posts: « Les 6 publications programmées sur ce compte repasseront… ». */
  scheduledOther: 'publications programmées sur ce compte repasseront en brouillon.',
  /** Absent from the mockup: a single scheduled post. */
  scheduledOne: 'La publication programmée sur ce compte repassera en brouillon.',
  /** Absent from the mockup: no scheduled post. */
  scheduledNone: 'Aucune publication n’est programmée sur ce compte.',
  /** Absent from the mockup: a count that the list does not give. */
  scheduledUnknown: 'Les publications programmées sur ce compte repasseront en brouillon.',
  the: 'Les',
  statsKept: 'Les statistiques passées sont conservées.',
  confirm: 'Oui, déconnecter',
  keep: 'Garder le compte',
  /** Toast once disconnected, from `docs/maquettes/textes.md`: the mockup draws none. */
  done: 'Compte déconnecté\u00a0: Fanal ne publie plus sur ce compte.',
  /** Absent from the mockup, as the failure of a reconnection says it. */
  failed: 'Le compte n’a pas pu être déconnecté. Réessayez.',
} as const;

/**
 * How the warning of the disconnection calls the account: « Fanal ne pourra plus publier sur
 * cette page. ». Absent from the mockup but for the Facebook page.
 */
export const ACCOUNT_DEMONSTRATIVES: Readonly<Record<Network, string>> = {
  facebook: 'cette page',
  linkedin: 'ce compte',
  youtube: 'cette chaîne',
  tiktok: 'ce compte',
  x: 'ce compte',
};

/** How the warning of the disconnection calls an account of a network unknown to the app. */
export const DEFAULT_ACCOUNT_DEMONSTRATIVE = 'ce compte';
