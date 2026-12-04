import type { QueryClient } from '@tanstack/react-query';

import type { CALENDAR_VIEWS } from './constants';

/** View of the calendar, one of {@link CALENDAR_VIEWS}. */
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

/** Search parameters of the calendar page. */
export interface CalendarSearch {
  /** View to show; the month view when missing. */
  vue?: CalendarView;
  /** A day of the month or week to show, `YYYY-MM-DD`; today when missing. */
  jour?: string;
  /** Id of the post detailed in the week view; the next one to go out when missing. */
  publication?: string;
}

/** Context that every route receives, for its loaders. */
export interface RouterContext {
  /** Client of the data layer, to load the data of a page before it shows. */
  queryClient: QueryClient;
}

/** Search parameters of the sign-in page. */
export interface LoginSearch {
  /**
   * Page of the app to open once signed in, with its search and hash, such as
   * "/calendrier?vue=semaine"; the dashboard when missing.
   */
  retour?: string;
}

/** Search parameters of the password reset page. */
export interface ForgotPasswordSearch {
  /**
   * Token of the password reset link that opened the page, from the e-mail; without it, the page
   * asks for a link.
   */
  jeton?: string;
}
