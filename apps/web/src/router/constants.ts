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
 * drops the "mobile" of its mockup title.
 */
export const PAGES = {
  dashboard: { title: 'Tableau de bord', documentTitle: 'Fanal, tableau de bord' },
  compose: { title: 'Nouvelle publication', documentTitle: 'Fanal, nouvelle publication' },
  calendar: { title: 'Calendrier', documentTitle: 'Fanal, calendrier' },
  drafts: { title: 'Brouillons', documentTitle: 'Fanal, brouillons' },
  review: { title: 'Publications à valider', documentTitle: 'Fanal, relire une publication' },
  accounts: { title: 'Comptes et équipe', documentTitle: 'Fanal, comptes' },
  accountSettings: { title: 'Paramètres du compte', documentTitle: 'Fanal, paramètres du compte' },
  stats: { title: 'Statistiques', documentTitle: 'Fanal, statistiques' },
  profile: { title: 'Mon profil', documentTitle: 'Fanal, mon profil' },
  menu: { title: 'Menu', documentTitle: 'Fanal, menu' },
  login: { title: 'Se connecter', documentTitle: 'Fanal, connexion' },
  signup: { title: 'Créer un compte', documentTitle: 'Fanal, créer un compte' },
  forgotPassword: { title: 'Mot de passe oublié', documentTitle: 'Fanal, mot de passe oublié' },
  notFound: { title: 'Cette page n’existe pas', documentTitle: 'Fanal, page introuvable' },
} as const satisfies Record<string, PageTitles>;

/** Views of the calendar, the value of its `vue` search parameter. */
export const CALENDAR_VIEWS = ['mois', 'semaine'] as const;
