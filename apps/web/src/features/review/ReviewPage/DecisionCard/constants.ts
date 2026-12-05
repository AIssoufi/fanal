import { buttonRecipe } from '@fanal/ui';

/** Look of « Retour au tableau de bord », a link with the look of the primary button. */
export const DASHBOARD_LINK_CLASS_NAME = buttonRecipe({ variant: 'primary' });

/**
 * Look of the way out of « Trop tard pour annuler », « Voir la publication » or « Retour au
 * tableau de bord », a link with the look of the secondary button.
 */
export const SECONDARY_LINK_CLASS_NAME = buttonRecipe({ variant: 'secondary' });
