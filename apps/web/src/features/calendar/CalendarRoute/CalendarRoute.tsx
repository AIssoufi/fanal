import { useSearch } from '@tanstack/react-router';

import { CalendarPage } from '../CalendarPage/CalendarPage';
import { WeekPage } from '../WeekPage/WeekPage';

/** Page of `/calendrier`: the month view, or the week view for `?vue=semaine`. */
export function CalendarRoute() {
  const { vue } = useSearch({ from: '/app/calendrier' });
  const isWeekView = vue === 'semaine';
  return isWeekView ? <WeekPage /> : <CalendarPage />;
}
