/** A page of the app, with the copy of its mockup. */
export interface AppPage {
  /** Address of the page, with its search parameters, such as "/calendrier?vue=semaine". */
  path: string;
  /** Title of the page, its level 1 heading. */
  title: string;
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
  /** Accessible name of the entry that stays current, such as "Comptes 5". */
  currentEntryName: string;
}

/** Accessible name of the sidebar, shared by the tablet rail and the mobile tab bar. */
export const NAVIGATION_NAME = 'Navigation principale';

/**
 * Entries of the list of the sidebar, in the order of the Sidebar mockup, with the counts of the
 * demo session (4 drafts, 5 connected accounts).
 */
export const SIDEBAR_ENTRIES = [
  {
    linkName: 'Tableau de bord',
    path: '/',
    title: 'Tableau de bord',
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
    title: 'Calendrier',
    documentTitle: 'Fanal, calendrier',
  },
  {
    linkName: 'Brouillons 4',
    path: '/brouillons',
    title: 'Brouillons',
    documentTitle: 'Fanal, brouillons',
  },
  {
    linkName: 'Comptes 5',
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

/** Link to the profile of the demo user, in the workspace card at the bottom of the sidebar. */
export const PROFILE_LINK = {
  linkName: 'Camille Roux, Mon profil',
  path: '/profil',
  title: 'Mon profil',
  documentTitle: 'Fanal, mon profil',
} as const satisfies SidebarDestination;

/** Pages under the entries of the list: a post, a view of the calendar, a social account. */
export const SUB_PAGES = [
  {
    path: '/publier/7f3a',
    title: 'Nouvelle publication',
    documentTitle: 'Fanal, nouvelle publication',
    currentEntryName: 'Publications',
  },
  {
    path: '/calendrier?vue=semaine',
    title: 'Calendrier',
    documentTitle: 'Fanal, calendrier',
    currentEntryName: 'Calendrier',
  },
  {
    path: '/comptes/maison-lumen-facebook',
    title: 'Paramètres du compte',
    documentTitle: 'Fanal, paramètres du compte',
    currentEntryName: 'Comptes 5',
  },
] as const satisfies readonly SubPage[];

/** An address that no route matches, which the server still answers with the app. */
export const NOT_FOUND_PAGE = {
  path: '/inconnue',
  title: 'Cette page n’existe pas',
  documentTitle: 'Fanal, page introuvable',
} as const satisfies AppPage;
