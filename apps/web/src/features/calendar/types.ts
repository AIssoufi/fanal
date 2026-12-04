import type { Network, PostStatus as EventStatus } from '@fanal/ui';

/** A day of the grid of a month. */
export interface CalendarDay {
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** Its number in its month, 1 to 31. */
  dayNumber: number;
  /** Whether it belongs to the month shown, rather than to the weeks around it. */
  isInMonth: boolean;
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
}

/** Number of posts of a month by state, for the counters of the Calendar mockup. */
export interface CalendarCounts {
  /** « Programmées ». */
  scheduled: number;
  /** « Brouillons ». */
  draft: number;
  /** « Publiées ». */
  published: number;
}
