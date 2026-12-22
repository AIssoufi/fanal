/**
 * Texts of the calendar, word for word from the Calendar mockup, but those marked as absent from
 * it (à valider par Adam).
 */
export const CALENDAR_TEXTS = {
  eyebrow: 'Planification',
  previousMonth: 'Mois précédent',
  today: 'Aujourd’hui',
  nextMonth: 'Mois suivant',
  previousWeek: 'Semaine précédente',
  nextWeek: 'Semaine suivante',
  /** « Semaine du 30 novembre », the title of a week. */
  weekOf: 'Semaine du',
  weekGrid: 'Semaine',
  /**
   * Decision of 6 December 2026: row above the hours of the week, for the posts before 08:00. A
   * non-breaking space keeps « 8 h » on one line in the narrow column of the hours.
   */
  beforeHours: 'Avant 8\u00a0h',
  /** Same decision: row under the hours of the week, for the posts after 19:00. */
  afterHours: 'Après 19\u00a0h',
  /** « Par Camille Roux », the author of the post detailed in the week. */
  by: 'Par',
  /** « Jeudi 3 décembre à 12 h 00 », the moment of the post detailed in the week. */
  at: 'à',
  edit: 'Modifier',
  preview: 'Voir l’aperçu',
  duplicate: 'Dupliquer',
  /** Not in the mockups: the way back of the full preview opened from the calendar. */
  backToCalendar: 'Retour au calendrier',
  /** Not in the mockups: the detail of a week without a post. */
  noPostThisWeek: 'Aucune publication cette semaine.',
  /** Not in the mockups: the accessible name of the switch between the two views. */
  views: 'Vue du calendrier',
  week: 'Semaine',
  month: 'Mois',
  newPost: 'Nouvelle publication',
  networks: 'Réseaux',
  monthGrid: 'Calendrier du mois',
  scheduled: 'Programmées',
  pendingReview: 'À valider',
  drafts: 'Brouillons',
  published: 'Publiées',
  upcoming: 'À venir',
  /** Not in the mockups: « À venir » without a post. */
  noUpcoming: 'Rien de prévu d’ici la fin du mois.',
  /** « 12 h 00 », the time of « À venir ». */
  hour: 'h',
  /** Between the time and the networks of « À venir », and between the networks. */
  metaSeparator: ' · ',
  listSeparator: ', ',
  /** « Aujourd’hui, jeudi 3 décembre », the title of the day chosen on a tablet. */
  todaySeparator: ', ',
  /** The day chosen on a tablet, without a post (TabletCalendar mockup). */
  nothingThatDay: 'Rien de prévu ce jour-là.',
  /** The week of a phone (MobileCalendar mockup). */
  weekDays: 'Jours de la semaine',
  /** « jeudi 3 décembre, 2 publications », the name of a day of the week for screen readers. */
  onePost: 'publication',
  severalPosts: 'publications',
  /** The day chosen on a phone, without a post, above « Programmer une publication ». */
  nothingPlanned: 'Rien de prévu ce jour-là',
  schedulePost: 'Programmer une publication',
} as const;

/** Heads of the columns of the month, from Monday, as the Calendar mockup writes them. */
export const WEEKDAY_HEADS = ['LUN.', 'MAR.', 'MER.', 'JEU.', 'VEN.', 'SAM.', 'DIM.'] as const;
