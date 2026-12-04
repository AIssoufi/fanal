import { useEffect, useState } from 'react';

import type { PostSort } from '../../../../../api/types';
import { DEFAULT_DRAFT_SORT, SEARCH_DELAY_MS } from '../../constants';

/** What {@link useDraftFilters} gives to the toolbar and to the list of the drafts. */
export interface DraftFilters {
  /** Text of the search field, as typed. */
  search: string;
  /** Changes the text of the search field. */
  setSearch: (search: string) => void;
  /** Text that the list searches: the typed one, once the typing paused. */
  query: string;
  /** Order of the list. */
  sort: PostSort;
  /** Changes the order of the list. */
  setSort: (sort: PostSort) => void;
}

/**
 * Holds the search and the order of the Drafts screen. The search reaches the list once the
 * typing pauses for {@link SEARCH_DELAY_MS}, so that each key does not ask the API; emptying the
 * field shows every draft at once.
 *
 * @returns The typed text, the searched text, the order, and how to change them.
 */
export function useDraftFilters(): DraftFilters {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<PostSort>(DEFAULT_DRAFT_SORT);

  useEffect(() => {
    const isCleared = search.trim() === '';
    const delayMs = isCleared ? 0 : SEARCH_DELAY_MS;
    const timer = setTimeout(() => {
      setQuery(search);
    }, delayMs);
    return () => {
      clearTimeout(timer);
    };
  }, [search]);

  return { search, setSearch, query, sort, setSort };
}
