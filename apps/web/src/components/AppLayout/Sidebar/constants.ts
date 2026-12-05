import type { NavigationItem, SessionSummary } from '../types';

/** One entry of the sidebar, with the count shown on its right. */
export interface SidebarItem extends NavigationItem {
  /** Field of the session that holds the count of the entry. */
  countKey?: keyof Pick<
    SessionSummary,
    'draftCount' | 'connectedAccountCount' | 'pendingReviewCount'
  >;
  /** Whether only a user who approves posts, an admin, has the entry. */
  isForReviewers?: boolean;
}

/**
 * Entries of the sidebar, in the order of the Sidebar mockup. « Publications à valider », from the
 * MobileMenu mockup, follows the drafts for an admin: the Sidebar mockup has no such entry.
 */
export const SIDEBAR_ITEMS: readonly SidebarItem[] = [
  { label: 'Tableau de bord', to: '/', exact: true },
  { label: 'Publications', to: '/publier' },
  { label: 'Calendrier', to: '/calendrier' },
  { label: 'Brouillons', to: '/brouillons', countKey: 'draftCount' },
  {
    label: 'Publications à valider',
    to: '/validation',
    countKey: 'pendingReviewCount',
    isForReviewers: true,
  },
  { label: 'Comptes', to: '/comptes', countKey: 'connectedAccountCount' },
  { label: 'Statistiques', to: '/statistiques' },
];

/** Name of the product, written next to the logo. */
export const PRODUCT_NAME = 'Fanal';
