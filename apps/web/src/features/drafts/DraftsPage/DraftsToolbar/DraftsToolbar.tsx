import { SegmentedControl, TextField } from '@fanal/ui';

import type { PostSort } from '../../../../api/types';
import { DRAFTS_TEXTS } from '../../constants/texts';
import { DEFAULT_DRAFT_SORT, DRAFT_SORT_OPTIONS, SEARCH_FIELD_ID } from '../constants';
import * as styles from './DraftsToolbar.css';

/** Props of {@link DraftsToolbar}. */
export interface DraftsToolbarProps {
  /**
   * Text of the search field.
   *
   * @default ''
   */
  search?: string;
  /** Called with the new text as the user types. */
  onSearchChange?: (search: string) => void;
  /**
   * Order of the list.
   *
   * @default 'updated'
   */
  sort?: PostSort;
  /** Called with the order the user picks. */
  onSortChange?: (sort: PostSort) => void;
}

/**
 * Search and order of the Drafts screen, from the Drafts mockup: "Rechercher un brouillon" on the
 * left, and the two orders on the right, which wrap under the search on a narrow screen.
 */
export function DraftsToolbar({
  search = '',
  onSearchChange,
  sort = DEFAULT_DRAFT_SORT,
  onSortChange,
}: DraftsToolbarProps) {
  return (
    <div className={styles.toolbar}>
      <TextField
        id={SEARCH_FIELD_ID}
        type="search"
        label={DRAFTS_TEXTS.searchLabel}
        placeholder={DRAFTS_TEXTS.searchPlaceholder}
        value={search}
        onChange={(event) => onSearchChange?.(event.target.value)}
        className={styles.search}
      />
      <SegmentedControl
        label={DRAFTS_TEXTS.sortLabel}
        options={DRAFT_SORT_OPTIONS}
        value={sort}
        onChange={onSortChange}
      />
    </div>
  );
}
