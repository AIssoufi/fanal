import { LANDING_X_VAR, LANDING_Y_VAR } from './constants';
import { landing } from './useSettledPost.css';

/**
 * Finds the link of a post in the calendar.
 *
 * @param postId Id of the post.
 * @returns The link, or `undefined` when the calendar does not show the post.
 */
export function findPostLink(postId: string): HTMLElement | undefined {
  const links = document.querySelectorAll<HTMLElement>('[data-post-id]');
  return [...links].find((link) => link.dataset.postId === postId);
}

/**
 * Finds the card of a post: the row of a day, whose link leaves room to « Déplacer », or the link
 * itself.
 *
 * @param postId Id of the post.
 * @returns The card, or `undefined` when the calendar does not show the post.
 */
export function findPostCard(postId: string): HTMLElement | undefined {
  const link = findPostLink(postId);
  return link?.closest<HTMLElement>('[data-post-card]') ?? link;
}

/**
 * Finds the line of a post in its day of the month of a tablet, which is no link.
 *
 * @param postId Id of the post.
 * @returns The line, or `undefined` when the calendar has none.
 */
export function findPostLine(postId: string): HTMLElement | undefined {
  const lines = document.querySelectorAll<HTMLElement>('[data-post-line]');
  return [...lines].find((line) => line.dataset.postLine === postId);
}

/**
 * Tells whether a post put back may take the focus: its own link has it still, or nothing has. A
 * user who went on elsewhere keeps their place.
 *
 * @param postId Id of the post.
 * @returns Whether the focus would not be taken from anything else.
 */
export function canTakeFocus(postId: string): boolean {
  const focused = document.activeElement;
  const isFocusNowhere = focused === null || focused === document.body;
  return isFocusNowhere || focused === findPostLink(postId);
}

/** Parameters of {@link playLanding}. */
export interface PlayLandingParams {
  /** Card of the post, at its place. */
  element: HTMLElement;
  /** Where the card was let go. */
  from: DOMRect;
}

/**
 * Moves a card from where it was let go to its place.
 *
 * @param params The card and where it was.
 */
export function playLanding({ element, from }: PlayLandingParams): void {
  const place = element.getBoundingClientRect();
  element.style.setProperty(LANDING_X_VAR, `${String(from.left - place.left)}px`);
  element.style.setProperty(LANDING_Y_VAR, `${String(from.top - place.top)}px`);
  element.classList.add(landing);
  element.addEventListener(
    'animationend',
    () => {
      element.classList.remove(landing);
    },
    { once: true },
  );
}
