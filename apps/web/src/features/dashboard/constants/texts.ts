/**
 * Texts of the dashboard, word for word from the Dashboard mockup, but those marked as absent
 * from it (à valider par Adam).
 */
export const DASHBOARD_TEXTS = {
  greeting: 'Bonjour',
  seeCalendar: 'Voir le calendrier',
  newPost: 'Nouvelle publication',
  scheduledIn: 'Programmées en',
  including: 'dont',
  today: 'aujourd’hui',
  drafts: 'Brouillons',
  withPlannedDate: 'avec une date prévue',
  publishedIn: 'Publiées en',
  connectedAccounts: 'Comptes connectés',
  toReconnectSoon: 'à reconnecter bientôt',
  todayTitle: 'Aujourd’hui',
  /** « 2 publications programmées », on the right of « Aujourd’hui ». */
  scheduledPost: 'publication programmée',
  scheduledPosts: 'publications programmées',
  /** Not in the mockups: « Aujourd’hui » without a post to go out. */
  noScheduledPost: 'Aucune publication programmée',
  edit: 'Modifier',
  thisWeek: 'Cette semaine',
  wholeCalendar: 'Tout le calendrier',
  /** Not in the mockups: « Cette semaine » without a post, as the week of the calendar says it. */
  noPostThisWeek: 'Aucune publication cette semaine.',
  /** Between the networks and the state of a post of « Aujourd’hui ». */
  metaSeparator: ' · ',
  /** Between the networks of a post. */
  listSeparator: ', ',
} as const;
