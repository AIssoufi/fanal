import { buttonRecipe, type SegmentedOption } from '@fanal/ui';

import type { CalendarView } from '../../../../router/types';
import { CALENDAR_TEXTS } from '../../constants/texts';

/** The two views of the calendar, in the order of the mockups. */
export const VIEW_OPTIONS: readonly SegmentedOption<CalendarView>[] = [
  { value: 'semaine', label: CALENDAR_TEXTS.week },
  { value: 'mois', label: CALENDAR_TEXTS.month },
];

/** Class of « Nouvelle publication », a link drawn as the primary button. */
export const NEW_POST_CLASS_NAME = buttonRecipe({ variant: 'primary' });

/** Names of the arrows of each view. */
export const ARROW_LABELS: Readonly<Record<CalendarView, { previous: string; next: string }>> = {
  mois: { previous: CALENDAR_TEXTS.previousMonth, next: CALENDAR_TEXTS.nextMonth },
  semaine: { previous: CALENDAR_TEXTS.previousWeek, next: CALENDAR_TEXTS.nextWeek },
};
