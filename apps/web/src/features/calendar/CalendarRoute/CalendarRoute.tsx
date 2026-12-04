import { useSearch } from '@tanstack/react-router';

import { PlaceholderPage } from '../../../components/PlaceholderPage/PlaceholderPage';
import { PAGES } from '../../../router/constants';
import { CalendarPage } from '../CalendarPage/CalendarPage';

/**
 * Page of `/calendrier`: the month view, or the placeholder of the week view until T14c builds
 * it, as `?vue=` asks.
 */
export function CalendarRoute() {
  const { vue } = useSearch({ from: '/app/calendrier' });
  const isWeekView = vue === 'semaine';
  return isWeekView ? <PlaceholderPage {...PAGES.calendar} /> : <CalendarPage />;
}
