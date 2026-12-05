import { belowDesktopOnly, phoneOnly } from '../styles/visibility.css';

/** Classes of the texts that only the narrow screens show. */
const COMPACT_SELECTOR = `.${belowDesktopOnly}, .${phoneOnly}`;

/**
 * Reads the text of an element as a desktop shows it, without the compact texts of
 * `ResponsiveText` that only phones or tablets show.
 *
 * @param element The element.
 * @returns Its text on a desktop; empty without an element.
 */
export function readWideText(element: Element | null | undefined): string {
  if (!element) {
    return '';
  }
  const copy = element.cloneNode(true);
  if (!(copy instanceof Element)) {
    return '';
  }
  copy.querySelectorAll(COMPACT_SELECTOR).forEach((compact) => {
    compact.remove();
  });
  return copy.textContent;
}
