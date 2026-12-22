import type { ColorGroup } from '../../utils/colorGroups';

/**
 * Groups of the Couleurs page, in the order of the SbColors mockup. A token joins the first group
 * that holds the start of its name; a test checks that every token of `tokens.json` has one.
 */
export const COLOR_GROUPS: readonly ColorGroup[] = [
  { title: 'Surfaces et bordures', prefixes: ['ground', 'surface', 'border'] },
  { title: 'Texte', prefixes: ['ink'] },
  { title: 'Accent', prefixes: ['accent', 'on-accent'] },
  { title: 'Navigation', prefixes: ['nav', 'on-nav'] },
  { title: 'Signal', prefixes: ['signal', 'on-signal'] },
  { title: 'États', prefixes: ['danger', 'on-danger', 'warning', 'on-warning', 'draft'] },
  { title: 'Réseaux', prefixes: ['net', 'on-network'] },
];

/** Title of the page. */
export const COLORS_TITLE = 'Couleurs';

/** End of the lede, after the number of tokens (SbColors mockup). */
export const COLORS_LEDE_END =
  'jetons de couleur, chacun avec sa valeur en thème clair (moitié gauche) et sombre (moitié ' +
  'droite). Le code les lit dans vars.color\u00a0; une couleur absente d’ici ne s’utilise pas.';

/** Token whose values the legend of the themes shows, as the mockup does. */
export const LEGEND_TOKEN = 'ground';

/** Columns of the grid of cards. */
export const COLOR_GRID_COLUMNS = 4;
