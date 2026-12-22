/**
 * Numbers and texts of the drag of a post, from the design package of 22 December 2026
 * (`docs/maquettes/2026-12-22-calendar-drag-and-drop`, `README.md` section 2 and `texts.md`).
 */
import { NO_BREAK_SPACE } from './moveTexts';

/** Movement that starts a drag with a mouse or a pen, in pixels. */
export const DRAG_THRESHOLD_PX = 6;

/** Distance from the edge of the window, or of a wide grid, under which it scrolls, in pixels. */
export const SCROLL_EDGE_PX = 48;

/** Scroll of the page or of the grid at each frame near an edge, in pixels. */
export const SCROLL_STEP_PX = 12;

/** Step of the time that a post takes in the hours of the week, in minutes. */
export const TIME_STEP_MINUTES = 15;

/** Time over an arrow of the header before the page turns, in milliseconds. */
export const ARROW_HOLD_MS = 600;

/** Time between the next pages while the post stays over the arrow, in milliseconds. */
export const ARROW_REPEAT_MS = 900;

/** Wait before a post being saved says so, in milliseconds. */
export const SAVING_NOTICE_DELAY_MS = 300;

/** Texts shown or read out while a post is held. */
export const DRAG_TEXTS = {
  pastDay: 'Jour passé',
  otherMonth: 'Autre mois',
  /** A slot of the week, or a row out of its hours, that has passed. */
  pastTime: 'Heure passée',
  /** « jeudi 3 décembre, place d’origine », read out alone: the day itself shows no target. */
  own: 'place d’origine',
  /** « « Portrait de verrier » : déplacement commencé, depuis jeudi 3 décembre à 12 h 00. » */
  lifted: `${NO_BREAK_SPACE}: déplacement commencé, depuis`,
  abandoned: 'Déplacement abandonné.',
} as const;

/** Toasts of a drag that moved nothing. */
export const DRAG_TOASTS = {
  published: `Cette publication est déjà partie${NO_BREAK_SPACE}: sa date ne change plus.`,
  beingSent: `Cette publication est en cours d’envoi${NO_BREAK_SPACE}: sa date ne change plus.`,
  failed: 'Cette publication est en échec. Ouvrez-la pour la réessayer ou la modifier.',
  adminOnly:
    'Cette publication est en cours de validation. Seul un administrateur peut changer sa date.',
  pastDay: 'Ce jour est passé. Choisissez aujourd’hui ou un jour à venir.',
  pastTime: 'Cette heure est passée. Choisissez une date et une heure à venir.',
  otherMonth:
    'Ce jour est dans un autre mois. Maintenez la publication sur la flèche pour y aller.',
} as const;
