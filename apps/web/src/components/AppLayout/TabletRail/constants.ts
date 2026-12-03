import type { NavigationItem } from '../types';

/** Entries of the tablet rail, in the order of the TabletRail mockup. */
export const RAIL_ITEMS: readonly NavigationItem[] = [
  { label: 'Accueil', to: '/', icon: 'home', exact: true },
  { label: 'Calendrier', to: '/calendrier', icon: 'calendar' },
  { label: 'Brouillons', to: '/brouillons', icon: 'edit' },
  { label: 'Stats', to: '/statistiques', icon: 'chart' },
  { label: 'Comptes', to: '/comptes', icon: 'users' },
];
