import type { StatsPeriod } from '../api/types';

/** Title of a page and of its browser tab. */
export interface PageTitles {
  /** Title of the page, such as "Brouillons". */
  title: string;
  /** Title of the browser tab, such as "Fanal, brouillons". */
  documentTitle: string;
}

/**
 * Titles of each page, from the mockups: the page title is the screen name of the mockups, the
 * tab title is the `<title>` of its mockup ("Fanal, brouillons"). The menu, a phone screen,
 * drops the "mobile" of its mockup title. The posts to review, which no mockup draws as a page,
 * take the name of their entry in the MobileMenu mockup; the screen of one post, whose title is
 * the name of the post, the title of the Review mockup.
 */
export const PAGES = {
  dashboard: { title: 'Tableau de bord', documentTitle: 'Fanal, tableau de bord' },
  compose: { title: 'Nouvelle publication', documentTitle: 'Fanal, nouvelle publication' },
  calendar: { title: 'Calendrier', documentTitle: 'Fanal, calendrier' },
  drafts: { title: 'Brouillons', documentTitle: 'Fanal, brouillons' },
  review: { title: 'Publications à valider', documentTitle: 'Fanal, publications à valider' },
  reviewPost: { title: 'Relire une publication', documentTitle: 'Fanal, relire une publication' },
  accounts: { title: 'Comptes et équipe', documentTitle: 'Fanal, comptes' },
  accountSettings: { title: 'Paramètres du compte', documentTitle: 'Fanal, paramètres du compte' },
  stats: { title: 'Statistiques', documentTitle: 'Fanal, statistiques' },
  profile: { title: 'Mon profil', documentTitle: 'Fanal, mon profil' },
  menu: { title: 'Menu', documentTitle: 'Fanal, menu' },
  login: { title: 'Se connecter', documentTitle: 'Fanal, connexion' },
  signup: { title: 'Créer un compte', documentTitle: 'Fanal, créer un compte' },
  googleSignup: {
    title: 'Finir votre inscription',
    documentTitle: 'Fanal, finir votre inscription',
  },
  forgotPassword: { title: 'Mot de passe oublié', documentTitle: 'Fanal, mot de passe oublié' },
  notFound: { title: 'Cette page n’existe pas', documentTitle: 'Fanal, page introuvable' },
  legalNotice: { title: 'Mentions légales', documentTitle: 'Fanal, mentions légales' },
  privacy: { title: 'Politique de confidentialité', documentTitle: 'Fanal, confidentialité' },
} as const satisfies Record<string, PageTitles>;

/** Views of the calendar, the value of its `vue` search parameter. */
export const CALENDAR_VIEWS = ['mois', 'semaine'] as const;

/**
 * Periods of the Stats screen in the address, the value of its `periode` search parameter, by
 * period of the API: `?periode=7j`, `30j` or `90j`.
 */
export const STATS_PERIOD_SLUGS = {
  '7d': '7j',
  '30d': '30j',
  '90d': '90j',
} as const satisfies Record<StatsPeriod, string>;

/** Form of the id of a post in an address, a UUID, as the API writes it. */
export const POST_ID_PATTERN = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu;

/** Form of the id of a social account in an address: a UUID too. */
export const ACCOUNT_ID_PATTERN = POST_ID_PATTERN;

/**
 * Reasons of a failed connection of a social account, which the API writes in `?echec=` of the
 * accounts page: the admin refused on the network, the connection expired, or another failure.
 */
export const CONNECTION_FAILURES = ['refus', 'expire', 'erreur'] as const;

/**
 * Reasons of a failed sign-in with Google, which the API writes in `?echec=` of the sign-in page:
 * the user left the page of Google, the sign-in expired, the account has no workspace, the API has
 * no client of Google, or another failure. An address without an account leads to the step of the
 * sign-up with Google instead.
 */
export const GOOGLE_SIGN_IN_FAILURES = [
  'refus',
  'expire',
  'sans-espace',
  'indisponible',
  'erreur',
] as const;

/**
 * Outcomes of the proof with Google of a user who deletes their account, which the API writes in
 * `?suppression=` of the profile: the proof is made, the user left the page of Google, it took
 * too long, they chose another Google account, another failure, or the API has no client of
 * Google. Nothing is deleted, whatever the outcome.
 */
export const ACCOUNT_DELETION_OUTCOMES = [
  'confirme',
  'refus',
  'expire',
  'autre-compte',
  'erreur',
  'indisponible',
] as const;

/** Address of the dashboard, where the app goes once signed in when no other page waits. */
export const DASHBOARD_PATH = '/';

/**
 * Origin that a return path is resolved against, to check that it stays in the app. Its
 * top-level domain is reserved, so it is never visited.
 */
export const RETURN_PATH_ORIGIN = 'https://fanal.invalid';
