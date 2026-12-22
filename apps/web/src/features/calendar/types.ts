import type { EventStatus, Network } from '@fanal/ui';

/** A day of a week. */
export interface WeekDay {
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** Its number in its month, 1 to 31. */
  dayNumber: number;
}

/** A day of the grid of a month. */
export interface CalendarDay extends WeekDay {
  /** Whether it belongs to the month shown, rather than to the weeks around it. */
  isInMonth: boolean;
}

/** Period of the calendar, as `GET /calendar` takes it. */
export interface CalendarPeriod {
  /** Midnight of its first day, on the clock of the user, in UTC. */
  from: string;
  /** Midnight of the day after its last one, on the clock of the user, in UTC. */
  to: string;
}

/** A post on the calendar, on the clock of the user. */
export interface CalendarEntry {
  /** Id of the post. */
  id: string;
  /** Day of its planned date, `YYYY-MM-DD`. */
  date: string;
  /** Time of its planned date, `HH:MM`. */
  time: string;
  /** Its title, or the start of its text. */
  title: string;
  /** State that the calendar draws. */
  status: EventStatus;
  /** Networks of its accounts, once each, in the order of the accounts. */
  networks: Network[];
  /** Whether the signed-in user may move it to another date; not by default. */
  canMove?: boolean;
}

/** Arrow of the header of the calendar. */
export type ArrowDirection = 'previous' | 'next';

/** Number of posts of a month by state, for the counters of the Calendar mockup. */
export interface CalendarCounts {
  /** « Programmées ». */
  scheduled: number;
  /** « À valider »: posts that wait for their review. */
  pendingReview: number;
  /** « Brouillons ». */
  draft: number;
  /** « Publiées ». */
  published: number;
}
