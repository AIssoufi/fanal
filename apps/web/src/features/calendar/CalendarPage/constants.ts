import { buttonRecipe, type SegmentedOption } from '@fanal/ui';

import type { CalendarView } from '../../../router/types';
import { CALENDAR_TEXTS } from '../constants/texts';

/** The two views of the calendar, in the order of the mockups. */
export const VIEW_OPTIONS: readonly SegmentedOption<CalendarView>[] = [
  { value: 'semaine', label: CALENDAR_TEXTS.week },
  { value: 'mois', label: CALENDAR_TEXTS.month },
];

/** Class of « Nouvelle publication », a link drawn as the primary button. */
export const NEW_POST_CLASS_NAME = buttonRecipe({ variant: 'primary' });

/** Months that the arrows move by. */
export const MONTH_STEP = 1;
