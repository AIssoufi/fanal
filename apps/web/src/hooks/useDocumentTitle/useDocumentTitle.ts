import { useEffect } from 'react';

/**
 * Sets the title of the browser tab, such as "Fanal, calendrier", so that each page has its own.
 * A blank or non-text title leaves the current one.
 *
 * @param title Title of the tab.
 */
export function useDocumentTitle(title: unknown): void {
  const hasTitle = typeof title === 'string' && title.trim() !== '';
  const nextTitle = hasTitle ? title.trim() : undefined;

  useEffect(() => {
    if (nextTitle !== undefined) {
      document.title = nextTitle;
    }
  }, [nextTitle]);
}
