import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle';
import * as styles from './PlaceholderPage.css';

/** Props of {@link PlaceholderPage}. */
export interface PlaceholderPageProps {
  /** Title of the page, such as "Brouillons". */
  title?: string;
  /** Title of the browser tab, such as "Fanal, brouillons". */
  documentTitle?: string;
}

/**
 * Page of a route whose ticket has not built the screen yet: its title only, and the title of the
 * tab. Each feature replaces it with its screen.
 */
export function PlaceholderPage({ title, documentTitle }: PlaceholderPageProps) {
  useDocumentTitle(documentTitle);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
    </div>
  );
}
