import { sanitize } from 'storybook/internal/csf';

/** Mouse button of a plain click: the main one. */
const MAIN_BUTTON = 0;

/** The parts of a click that tell whether it opens a link in place. */
export type ClickKeys = Pick<
  MouseEvent,
  'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'defaultPrevented'
>;

/**
 * Builds the address of a page or a group of the sidebar, from the page of the stories (an
 * `iframe.html`) to the interface around it. Storybook opens the first entry whose id starts
 * with the one of the title: a page, or the first story of a component.
 *
 * @param title Title in the sidebar, such as `Fondations/Couleurs` or `Composants/Actions/Button`.
 * @returns The address, such as `./?path=/story/fondations-couleurs`.
 * @example
 * toStorybookHref('Composants/Actions/Button'); // './?path=/story/composants-actions-button'
 */
export function toStorybookHref(title: string): string {
  return `./?path=/story/${sanitize(title)}`;
}

/**
 * Tells whether a click opens a link in place: the main button, without a key that asks for a
 * new tab or window, and not already handled.
 *
 * @param event The click.
 * @returns Whether the page can take the click over.
 */
export function isPlainClick(event: ClickKeys): boolean {
  const hasModifier = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  return event.button === MAIN_BUTTON && !hasModifier && !event.defaultPrevented;
}
