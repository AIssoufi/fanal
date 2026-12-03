/** Sizes of a dialog: `sm` for a short question, `md` for a form, `lg` for a long form. */
export const DIALOG_SIZES = ['sm', 'md', 'lg'] as const;

/**
 * Width of each dialog size, from the mockups (480 px for "Supprimer le brouillon", 560 px for
 * "Publication programmée", 640 px for "Créer un fil"). The tokens have no layout widths.
 */
export const DIALOG_WIDTHS = { sm: '480px', md: '560px', lg: '640px' } as const;

/**
 * Opacity of the veil over the page behind a dialog, in the navigation color. The mockups show
 * dialogs alone on a grey board and ask for a veil in the app, with no value.
 */
export const BACKDROP_OPACITY = '60%';

/** Accessible name of the close button, as in the mockups. */
export const CLOSE_LABEL = 'Fermer';
