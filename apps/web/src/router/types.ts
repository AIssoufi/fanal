import type { QueryClient } from '@tanstack/react-query';

import type { CALENDAR_VIEWS } from './constants';

/** View of the calendar, one of {@link CALENDAR_VIEWS}. */
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

/** Search parameters of the calendar page. */
export interface CalendarSearch {
  /** View to show; the month view when missing. */
  vue?: CalendarView;
}

/** Context that every route receives, for its loaders. */
export interface RouterContext {
  /** Client of the data layer, to load the data of a page before it shows. */
  queryClient: QueryClient;
}
