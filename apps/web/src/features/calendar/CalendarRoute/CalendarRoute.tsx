import { useSearch } from '@tanstack/react-router';

import { useMediaQuery } from '../../../hooks/useMediaQuery/useMediaQuery';
import { PHONE_MEDIA } from '../../../styles/media';
import { CalendarPage } from '../CalendarPage/CalendarPage';
import { PhoneCalendar } from '../PhoneCalendar/PhoneCalendar';
import { WeekPage } from '../WeekPage/WeekPage';

/**
 * Page of `/calendrier`: the month view, or the week view for `?vue=semaine`. On a phone, the
 * month view gives way to the week and day of the MobileCalendar mockup.
 */
export function CalendarRoute() {
  const { vue } = useSearch({ from: '/app/calendrier' });
  const isPhone = useMediaQuery(PHONE_MEDIA);
  const isWeekView = vue === 'semaine';
  if (isWeekView) {
    return <WeekPage />;
  }
  return isPhone ? <PhoneCalendar /> : <CalendarPage />;
}
