import { version } from '../../../../package.json';

/** Texts of the menu, word for word from the MobileMenu mockup, but those marked as absent. */
export const MENU_TEXTS = {
  sections: 'Autres sections',
  drafts: 'Brouillons',
  accounts: 'Comptes et équipe',
  review: 'Publications à valider',
  settings: 'Réglages et notifications',
  demo: 'Démo technique',
  separator: ' · ',
} as const;

/** Box « Démo partagée » of the menu of Visiteur Démo, from the MobileDemo mockup. */
export const DEMO_MENU_TEXTS = {
  title: 'Démo partagée',
  message:
    'Les autres visiteurs voient vos changements, et tout revient à zéro chaque nuit. Rien ne part vraiment sur les réseaux.',
} as const;

/**
 * Badge of the accounts to reconnect: « 1 alerte » comes from the MobileMenu mockup, the plural
 * « alertes » is absent from it (à valider par Adam).
 */
export const ALERT_LABELS = {
  one: 'alerte',
  many: 'alertes',
} as const;

/** Version of the web app, from its `package.json`, which release-please keeps up to date. */
export const APP_VERSION = version;
