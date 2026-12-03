import type { NavigationItem } from '../types';

/** Tabs before the link to the composer, as in the MobileTabBar mockup. */
export const LEADING_TABS: readonly NavigationItem[] = [
  { label: 'Accueil', to: '/', icon: 'home', exact: true },
  { label: 'Calendrier', to: '/calendrier', icon: 'calendar' },
];

/** Tabs after the link to the composer. */
export const TRAILING_TABS: readonly NavigationItem[] = [
  { label: 'Stats', to: '/statistiques', icon: 'chart' },
  { label: 'Menu', to: '/menu', icon: 'menu' },
];
