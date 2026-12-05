import { Link } from '@tanstack/react-router';

import { COMPOSE_TEXTS } from '../../constants/texts';
import * as styles from './PhoneHeader.css';

/** Props of {@link PhoneHeader}. */
export interface PhoneHeaderProps {
  /**
   * Title of the page, its only first-level heading.
   *
   * @default 'Nouvelle publication'
   */
  title?: string;
  /**
   * Whether the preview shows in place of the text.
   *
   * @default false
   */
  isPreviewing?: boolean;
  /** Called with the opposite of `isPreviewing` when the user presses « Aperçu ». */
  onPreviewChange?: (isPreviewing: boolean) => void;
}

/**
 * Header of the editor on a phone, from the MobileCompose mockup, which stays at the top while the
 * page scrolls: « Annuler », which goes back to the dashboard, the title, and « Aperçu », a toggle
 * button that shows the preview in place of the text.
 */
export function PhoneHeader({
  title = COMPOSE_TEXTS.title,
  isPreviewing = false,
  onPreviewChange,
}: PhoneHeaderProps) {
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.cancel}>
        {COMPOSE_TEXTS.cancel}
      </Link>
      <h1 tabIndex={-1} className={styles.title}>
        {title}
      </h1>
      <button
        type="button"
        aria-pressed={isPreviewing}
        className={styles.previewRecipe({ pressed: isPreviewing })}
        onClick={() => onPreviewChange?.(!isPreviewing)}
      >
        {COMPOSE_TEXTS.previewView}
      </button>
    </header>
  );
}
