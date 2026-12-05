import type { NavigationItem } from '../types';

/**
 * Entries of the tablet rail, in the order of the TabletRail mockup. « À valider », the title of
 * the posts to review on the TabletHome mockup, follows the drafts for an admin, as in the
 * sidebar: the TabletRail mockup has no such entry.
 */
export const RAIL_ITEMS: readonly NavigationItem[] = [
  { label: 'Accueil', to: '/', icon: 'home', exact: true },
  { label: 'Calendrier', to: '/calendrier', icon: 'calendar' },
  { label: 'Brouillons', to: '/brouillons', icon: 'edit' },
  { label: 'À valider', to: '/validation', icon: 'check', isForReviewers: true },
  { label: 'Stats', to: '/statistiques', icon: 'chart' },
  { label: 'Comptes', to: '/comptes', icon: 'users' },
];
