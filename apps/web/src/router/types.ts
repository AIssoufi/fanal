import type { QueryClient } from '@tanstack/react-query';

import type { Network } from '../api/types';
import type {
  ACCOUNT_DELETION_OUTCOMES,
  CALENDAR_VIEWS,
  CONNECTION_FAILURES,
  GOOGLE_SIGN_IN_FAILURES,
  STATS_PERIOD_SLUGS,
} from './constants';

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

/** Reason of a failed connection of a social account, in `?echec=` of the accounts page. */
export type ConnectionFailure = (typeof CONNECTION_FAILURES)[number];

/** Search parameters of the accounts page, where the network sends the browser back. */
export interface AccountsSearch {
  /** Id of the account that a connection just connected. */
  connecte?: string;
  /** Id of the account that a reconnection just renewed. */
  reconnecte?: string;
  /**
   * Id of the account whose Reconnect dialog opens at its first step, from « Reconnecter » of the
   * dashboard.
   */
  reconnecter?: string;
  /** Why a connection failed. */
  echec?: ConnectionFailure;
  /** Network that answered with the error, such as `linkedin`, beside `echec` only. */
  reseau?: Network;
}

/** Period of the Stats screen in the address, one of {@link STATS_PERIOD_SLUGS}. */
export type StatsPeriodSlug = (typeof STATS_PERIOD_SLUGS)[keyof typeof STATS_PERIOD_SLUGS];

/** Search parameters of the Stats screen. */
export interface StatsSearch {
  /** Period of the figures; 30 days when missing. */
  periode?: StatsPeriodSlug;
}

/** Search parameters of the review page. */
export interface ReviewSearch {
  /** Id of the post to review; the list of the posts to review when missing. */
  publication?: string;
}

/**
 * Outcome of the proof with Google of a user who deletes their account, in `?suppression=` of the
 * profile.
 */
export type AccountDeletionOutcome = (typeof ACCOUNT_DELETION_OUTCOMES)[number];

/** Search parameters of the profile, where Google sends the browser back. */
export interface ProfileSearch {
  /** Outcome of the proof with Google that the deletion of the account asks for. */
  suppression?: AccountDeletionOutcome;
}

/** Context that every route receives, for its loaders. */
export interface RouterContext {
  /** Client of the data layer, to load the data of a page before it shows. */
  queryClient: QueryClient;
}

/** Reason of a failed sign-in with Google, in `?echec=` of the sign-in page. */
export type GoogleSignInFailure = (typeof GOOGLE_SIGN_IN_FAILURES)[number];

/** Search parameters of the sign-in page. */
export interface LoginSearch {
  /**
   * Page of the app to open once signed in, with its search and hash, such as
   * "/calendrier?vue=semaine"; the dashboard when missing.
   */
  retour?: string;
  /** Why the last sign-in with Google failed, when the API sent the browser back with it. */
  echec?: GoogleSignInFailure;
}

/** Search parameters of a page opened by the link of an e-mail: password reset or invitation. */
export interface LinkTokenSearch {
  /**
   * Token of the link that opened the page, from the e-mail. Without it, the password reset asks
   * for a link, and the invitation tells that the link no longer works.
   */
  jeton?: string;
}
