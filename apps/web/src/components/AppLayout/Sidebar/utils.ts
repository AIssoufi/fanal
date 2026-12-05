import type { SessionSummary } from '../types';
import { keepAllowedItems } from '../utils';
import { SIDEBAR_ITEMS, type SidebarItem } from './constants';

/**
 * Gives the entries of the sidebar that the user has: every entry, but those of the admins for a
 * user who does not approve posts or whose role is not known yet.
 *
 * @param session What the navigation knows of the user.
 * @returns The entries, in their order.
 * @example getSidebarItems({ canReviewPosts: true })
 */
export function getSidebarItems(session?: SessionSummary): readonly SidebarItem[] {
  return keepAllowedItems({ items: SIDEBAR_ITEMS, session });
}
