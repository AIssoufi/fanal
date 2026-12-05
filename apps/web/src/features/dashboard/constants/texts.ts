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
  /** Shorter labels and lines of the figures on a tablet or a phone (TabletHome mockup). */
  scheduled: 'Programmées',
  published: 'Publiées',
  /** « en décembre », under « Programmées » and « Publiées » on a tablet. */
  in: 'en',
  /** « 3 datés », under « Brouillons » on a tablet. */
  dated: 'datés',
  /** Not in the mockups: the singular of « datés ». */
  datedOne: 'daté',
  /** « 1 à reconnecter », under « Comptes » on a tablet. */
  toReconnect: 'à reconnecter',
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
  pendingTitle: 'À valider',
  accountsTitle: 'Comptes',
  /** « La connexion au compte TikTok lumen.atelier expire dans 5 jours. » */
  connectionOf: 'La connexion au compte',
  expires: 'expire',
  /** Not in the mockups, which tell an expiry to come: « … a expiré. ». */
  expired: 'a expiré',
  reconnect: 'Reconnecter',
  /** « 4 autres comptes connectés et à jour. », under the accounts to reconnect. */
  otherAccountsUpToDate: 'autres comptes connectés et à jour.',
  /** Not in the mockups: the singular of « autres comptes connectés et à jour ». */
  otherAccountUpToDate: 'autre compte connecté et à jour.',
  /** Not in the mockups: the accounts when none asks to be reconnected. */
  accountsUpToDate: 'comptes connectés et à jour.',
  /** Not in the mockups: the singular of « comptes connectés et à jour ». */
  accountUpToDate: 'compte connecté et à jour.',
  /** Not in the mockups: a workspace without a working account. */
  noAccount: 'Aucun compte connecté.',
  tipTitle: 'Conseil',
  /** « Aucune publication n’est prévue le week-end du 12 décembre. » */
  quietWeekend: 'Aucune publication n’est prévue le week-end du',
  tikTokTip: 'Une vidéo courte sur TikTok le samedi garderait le fil actif.',
  /** Not in the mockups: the tip of a workspace without a TikTok account. */
  saturdayTip: 'Une publication le samedi garderait le fil actif.',
  /** Next to the skeletons, while the first reads have not answered. */
  loading: 'Chargement des données…',
  /** Not in the mockups, which only tell that a message offers to retry after 10 seconds. */
  slowLoading: 'Le chargement prend plus de temps que prévu.',
  retry: 'Réessayer',
  /** The link to the calendar of a tablet, in the place of « Voir le calendrier ». */
  calendar: 'Calendrier',
  /** Name of the avatar of a phone, which opens the menu. */
  menuAndProfile: 'Menu et profil',
  /** « TikTok : la connexion expire dans 5 jours. », the alert of a phone. */
  networkSeparator: ' : ',
  connection: 'la connexion',
  /** « À valider · 2 » on a tablet or a phone. */
  countSeparator: '· ',
  /** No post to review, on a tablet or a phone (TabletHome and MobileHome mockups). */
  allApproved: 'Tout est validé.',
} as const;
