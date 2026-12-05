/** A page of the app, with the copy of its mockup. */
export interface AppPage {
  /** Address of the page, with its search parameters, such as "/calendrier?vue=semaine". */
  path: string;
  /**
   * Title of the page, its level 1 heading; a pattern for a title that names the user, such as
   * « Bonjour Camille ».
   */
  title: string | RegExp;
  /** Title of the browser tab. */
  documentTitle: string;
}

/** A page that a link of the sidebar leads to. */
export interface SidebarDestination extends AppPage {
  /** Accessible name of the link: its text, then its count when it has one ("Brouillons 4"). */
  linkName: string;
}

/** A page under an entry of the list of the sidebar, which keeps that entry current. */
export interface SubPage extends AppPage {
  /** Accessible name of the entry that stays current, such as "Comptes". */
  currentEntryName: string;
}

/** Month and year of today on the clock of Paris, the zone of the accounts of the tests. */
const CURRENT_MONTH = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Paris',
}).format(new Date());

/** Title of the month view of the calendar, the current month: « Décembre 2026 ». */
const CALENDAR_MONTH_TITLE = `${CURRENT_MONTH.charAt(0).toLocaleUpperCase('fr-FR')}${CURRENT_MONTH.slice(1)}`;

/** Accessible name of the sidebar, shared by the tablet rail and the mobile tab bar. */
export const NAVIGATION_NAME = 'Navigation principale';

/**
 * Entries of the list of the sidebar, in the order of the Sidebar mockup. They show no count: the
 * session of the API gives none yet (tickets T09 and T17).
 */
export const SIDEBAR_ENTRIES = [
  {
    linkName: 'Tableau de bord',
    path: '/',
    // The dashboard greets the user by their first name, which each journey chooses.
    title: /^Bonjour\b/u,
    documentTitle: 'Fanal, tableau de bord',
  },
  {
    linkName: 'Publications',
    path: '/publier',
    title: 'Nouvelle publication',
    documentTitle: 'Fanal, nouvelle publication',
  },
  {
    linkName: 'Calendrier',
    path: '/calendrier',
    title: CALENDAR_MONTH_TITLE,
    documentTitle: 'Fanal, calendrier',
  },
  {
    // The workspace of the navigation account has no draft: the sidebar counts 0.
    linkName: 'Brouillons 0',
    path: '/brouillons',
    title: 'Brouillons',
    documentTitle: 'Fanal, brouillons',
  },
  {
    linkName: 'Comptes',
    path: '/comptes',
    title: 'Comptes et équipe',
    documentTitle: 'Fanal, comptes',
  },
  {
    linkName: 'Statistiques',
    path: '/statistiques',
    title: 'Statistiques',
    documentTitle: 'Fanal, statistiques',
  },
] as const satisfies readonly SidebarDestination[];

/** Button of the sidebar that opens the composer, above the list. */
export const COMPOSE_LINK = {
  linkName: 'Nouvelle publication',
  path: '/publier',
  title: 'Nouvelle publication',
  documentTitle: 'Fanal, nouvelle publication',
} as const satisfies SidebarDestination;

/** Link to the profile of the account of the journeys, in the workspace card of the sidebar. */
export const PROFILE_LINK = {
  linkName: 'Camille Roux, Mon profil',
  path: '/profil',
  title: 'Mon profil',
  documentTitle: 'Fanal, mon profil',
} as const satisfies SidebarDestination;

/**
 * Pages under the entries of the list: a view of the calendar. The address of a post, which needs
 * a saved post, is checked by the journey of the drafts; the settings of a social account, which
 * need a connected account, by the journey of the accounts.
 */
export const SUB_PAGES = [
  {
    path: '/calendrier?vue=semaine&jour=2026-12-03',
    title: 'Semaine du 30 novembre',
    documentTitle: 'Fanal, calendrier',
    currentEntryName: 'Calendrier',
  },
] as const satisfies readonly SubPage[];

/** An address that no route matches, which the server still answers with the app. */
export const NOT_FOUND_PAGE = {
  path: '/inconnue',
  title: 'Cette page n’existe pas',
  documentTitle: 'Fanal, page introuvable',
} as const satisfies AppPage;

/** An account of the app, as the journeys sign it up and in. */
export interface E2eAccount {
  /** "Prénom et nom". */
  name: string;
  /** Address, unique in the database of the run. */
  email: string;
  /** Password, which follows the rules of the API. */
  password: string;
  /** Name of the workspace that the sign-up creates. */
  workspaceName: string;
}

/**
 * Account that the navigation journeys sign in with, created by the setup project in the database
 * of the run, which holds the demo alone: the user and the workspace of the Sidebar mockup. Its
 * address stays out of the domain of the demo, whose seed owns `camille@maisonlumen.fr`. Its
 * password only opens that throwaway database.
 */
export const NAVIGATION_ACCOUNT = {
  name: 'Camille Roux',
  email: 'camille@atelier-roux.fr',
  password: 'Lanterne2026',
  workspaceName: 'Maison Lumen',
} as const satisfies E2eAccount;
