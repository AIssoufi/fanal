import { describe, expect, it, vi } from 'vitest';

import { followAuthorization } from './navigation';

/**
 * Follows an address with spies in place of the navigation.
 *
 * @param url Address that the API answered.
 * @returns The spies of the path opened in the app and of the site left for.
 */
function follow(url: string) {
  const openInApp = vi.fn();
  const leave = vi.fn();
  followAuthorization({ url, openInApp, leave });
  return { openInApp, leave };
}

describe('followAuthorization', () => {
  it('leaves the app for the page of a network', () => {
    const url =
      'https://api.fanal.issoufi.fr/simulator/linkedin/authorize?state=abc&code_challenge=x';

    const { openInApp, leave } = follow(url);

    expect(leave).toHaveBeenCalledExactlyOnceWith(url);
    expect(openInApp).not.toHaveBeenCalled();
  });

  it('opens an address of the app itself without leaving it, with its search', () => {
    const { openInApp, leave } = follow(`${window.location.origin}/comptes?connecte=abc`);

    expect(openInApp).toHaveBeenCalledExactlyOnceWith('/comptes?connecte=abc');
    expect(leave).not.toHaveBeenCalled();
  });

  it('reads a relative address against the page, and drops its fragment', () => {
    const { openInApp } = follow('/comptes?echec=refus#haut');

    expect(openInApp).toHaveBeenCalledExactlyOnceWith('/comptes?echec=refus');
  });

  it('leaves for another port of the same host, which is another origin', () => {
    const other = new URL(window.location.href);
    other.port = other.port === '8000' ? '8001' : '8000';

    const { openInApp, leave } = follow(`${other.origin}/comptes`);

    expect(leave).toHaveBeenCalledExactlyOnceWith(`${other.origin}/comptes`);
    expect(openInApp).not.toHaveBeenCalled();
  });

  it('throws on an address that cannot be read', () => {
    expect(() => follow('http://[::1')).toThrow(TypeError);
  });
});
