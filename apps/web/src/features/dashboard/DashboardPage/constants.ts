import { buttonRecipe } from '@fanal/ui';

/** Narrowest width of the column of the posts before the aside goes under it, as in the mockup. */
export const POSTS_COLUMN_BASIS = '520px';

/** Narrowest width of the column on the right, as in the mockup. */
export const ASIDE_COLUMN_BASIS = '340px';

/** Width of the box of a day, so that the titles line up, as in the mockup. */
export const DAY_WIDTH = '48px';

/** Class of the "Voir le calendrier" link, drawn as the secondary button of the mockup. */
export const CALENDAR_LINK_CLASS_NAME = buttonRecipe({ variant: 'secondary' });

/** Class of the "Nouvelle publication" link, drawn as the primary button of the mockup. */
export const NEW_POST_LINK_CLASS_NAME = buttonRecipe({ variant: 'primary' });
