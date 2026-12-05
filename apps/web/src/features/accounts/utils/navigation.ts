/**
 * Leaves the app for another site, such as the authorization page of a network: the page
 * unloads, and the site sends the browser back later.
 *
 * @param href Absolute address to go to.
 */
export function leaveApp(href: string): void {
  window.location.assign(href);
}

/** Parameters of {@link followAuthorization}. */
export interface FollowAuthorizationParams {
  /** Address of the authorization page that the API answered. */
  url: string;
  /** Opens a path of the app, with its search, without leaving the page. */
  openInApp: (href: string) => void;
  /**
   * Leaves the app for another site.
   *
   * @default leaveApp
   */
  leave?: (href: string) => void;
}

/**
 * Sends the browser to the authorization page of a network. An address of the app itself, as the
 * mocks answer, opens in the app without reloading it, so that the session of the mocks, which
 * lives in the page, stays; any other address leaves the app.
 *
 * @param params The address, and how to open a path of the app.
 */
export function followAuthorization({
  url,
  openInApp,
  leave = leaveApp,
}: FollowAuthorizationParams): void {
  const target = new URL(url, window.location.href);
  if (target.origin === window.location.origin) {
    openInApp(`${target.pathname}${target.search}`);
    return;
  }
  leave(target.href);
}
