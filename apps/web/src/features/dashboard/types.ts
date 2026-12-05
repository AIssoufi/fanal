import type { PostStatus } from '../../api/types';
import type { CalendarEntry } from '../calendar/types';

/** A post of the dashboard, on the clock of the user, with the state the API gives it. */
export interface DashboardPost extends Omit<CalendarEntry, 'status'> {
  /** State of the post, as its pill writes it: « Programmée », « Brouillon », « À valider »… */
  status: PostStatus;
}
