/** A media query list of the fake `matchMedia`, which a test can make match or not. */
interface FakeMediaQueryList {
  /** The list that `matchMedia` gives. */
  list: MediaQueryList;
  /** Its listeners of `change`. */
  listeners: Set<() => void>;
}

/** What {@link mockMatchMedia} gives a test. */
export interface MatchMediaMock {
  /** Makes the queries listed match, and the others not, then tells their listeners. */
  setMatching: (queries: readonly string[]) => void;
  /** Number of listeners of a query. */
  countListeners: (query: string) => number;
  /** Gives the window its own `matchMedia` back, or none. */
  restore: () => void;
}

/**
 * Gives jsdom, which has no `matchMedia`, a fake one whose matching queries the test sets, such
 * as {@link TABLET_ONLY_MEDIA} to render the tablet layout of a page.
 *
 * @param matching The queries that match at first.
 * @returns How to change them, count their listeners and take `matchMedia` away.
 */
export function mockMatchMedia(matching: readonly string[] = []): MatchMediaMock {
  const original = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  let matches = new Set(matching);
  const lists = new Map<string, FakeMediaQueryList>();

  const getList = (query: string): FakeMediaQueryList => {
    const known = lists.get(query);
    if (known) {
      return known;
    }
    const listeners = new Set<() => void>();
    const list = {
      media: query,
      get matches() {
        return matches.has(query);
      },
      addEventListener: (_type: string, listener: () => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: () => void) => {
        listeners.delete(listener);
      },
    } as unknown as MediaQueryList;
    const created = { list, listeners };
    lists.set(query, created);
    return created;
  };

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => getList(query).list,
  });

  return {
    setMatching: (queries) => {
      matches = new Set(queries);
      lists.forEach(({ listeners }) => {
        listeners.forEach((listener) => {
          listener();
        });
      });
    },
    countListeners: (query) => lists.get(query)?.listeners.size ?? 0,
    restore: () => {
      Reflect.deleteProperty(window, 'matchMedia');
      if (original) {
        Object.defineProperty(window, 'matchMedia', original);
      }
    },
  };
}
