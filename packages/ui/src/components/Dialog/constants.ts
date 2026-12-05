/**
 * Sizes of a dialog: `sm` for a short question, `md` for a form, `lg` for a long form, `xl` for a
 * grid to choose from.
 */
export const DIALOG_SIZES = ['sm', 'md', 'lg', 'xl'] as const;

/**
 * Places of the mark of a dialog: `top`, above the title, as the alerts of the mockups, or
 * `start`, beside the title and the description, as the badge of the network in "Paramètres du
 * compte".
 */
export const DIALOG_ICON_POSITIONS = ['top', 'start'] as const;

/**
 * Width of each dialog size, from the mockups (480 px for "Supprimer le brouillon", 560 px for
 * "Publication programmée", 640 px for "Créer un fil", 860 px for "Ajouter un média"). The tokens
 * have no layout widths.
 */
export const DIALOG_WIDTHS = { sm: '480px', md: '560px', lg: '640px', xl: '860px' } as const;

/**
 * Opacity of the veil over the page behind a dialog, in the navigation color. The mockups show
 * dialogs alone on a grey board and ask for a veil in the app, with no value.
 */
export const BACKDROP_OPACITY = '60%';

/** Accessible name of the close button, as in the mockups. */
export const CLOSE_LABEL = 'Fermer';
