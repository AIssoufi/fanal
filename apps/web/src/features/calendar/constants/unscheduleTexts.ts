import { SCHEDULE_SWITCH_FAILURES, SCHEDULED_TEXTS } from '../../compose/constants/texts';
import { NO_BREAK_SPACE } from './moveTexts';

/**
 * Texts of « Annuler la programmation » in the detail of an approved post, word for word from the
 * decision of the designer on issue 219, in `texts.md` of the design package of 22 December 2026
 * (`docs/maquettes/2026-12-22-calendar-drag-and-drop`). The action and its failures are those of
 * the Scheduled dialog of the editor.
 */
export const UNSCHEDULE_TEXTS = {
  unschedule: SCHEDULED_TEXTS.cancel,
  title: `Annuler la programmation${NO_BREAK_SPACE}?`,
  /** « « Portrait de verrier » ne partira pas le jeudi 3 décembre à 12 h 00 et reviendra… » */
  willNotGoOut: 'ne partira pas',
  on: 'le',
  backToDrafts: 'et reviendra dans les brouillons.',
  reviewAgain: 'Pour la programmer de nouveau, vous devrez la soumettre pour validation.',
  /** What follows for a daily post. */
  nextOnes: 'Les suivantes ne partiront pas non plus.',
  keep: 'Garder la programmation',
  failed: SCHEDULE_SWITCH_FAILURES.unscheduleFailed,
} as const;

/** Toasts of the same action. */
export const UNSCHEDULE_TOASTS = {
  done: 'Programmation annulée. La publication est dans les brouillons, à la même date.',
  tooLate: SCHEDULE_SWITCH_FAILURES.unscheduleRefused,
} as const;
