import type { Network } from '../../../api/types';
import type { ConnectionFailure } from '../../../router/types';

/** Texts of the connected accounts of the Accounts mockup. */
export const ACCOUNTS_TEXTS = {
  title: 'Comptes connectés',
  connect: 'Connecter un compte',
  add: 'Ajouter un compte',
  addNetworks: 'Facebook, LinkedIn, YouTube, TikTok ou X',
  connected: 'Connecté',
  /** Absent from the mockups, which tell an expiry to come (ticket T17c). */
  expired: 'Connexion expirée',
  publishedIn: 'Publiées en',
  scheduled: 'Programmées',
  settings: 'Paramètres',
  account: 'compte',
  accounts: 'comptes',
  allUpToDate: 'tous à jour',
  /** Absent from the mockups, which show five accounts: the singular of « tous à jour ». */
  upToDate: 'à jour',
  toReconnect: 'à reconnecter',
  /** Absent from the mockups, which always show accounts. */
  none: 'Aucun compte',
  failed: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
  retry: 'Réessayer',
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
  windowStart: 'Une fenêtre',
  windowEnd: 'va s’ouvrir. Connectez-vous avec le compte qui gère la page, puis autorisez Fanal.',
  can: 'Fanal pourra',
  cannot: 'Fanal ne pourra pas',
  cancel: 'Annuler',
  next: 'Continuer',
  continueTo: 'Continuer vers',
  back: 'Retour',
  backToAccounts: 'Retour aux comptes',
  compose: 'Créer une publication',
  added: 'ajouté',
  accountOf: 'Compte',
  /** Absent from the mockup without a network: the account is gone meanwhile. */
  addedAlone: 'Compte ajouté',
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
 * Messages of a connection that failed, by the reason that the API gives. Absent from the
 * mockups.
 */
export const FAILURE_MESSAGES: Readonly<Record<ConnectionFailure, string>> = {
  refus: 'Connexion annulée : le réseau n’a pas autorisé Fanal.',
  expire: 'La connexion a pris trop de temps. Recommencez depuis « Connecter un compte ».',
  erreur: 'Le compte n’a pas pu être connecté. Réessayez.',
};
