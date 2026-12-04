import type { SegmentedOption } from '@fanal/ui';

import type { PostSort } from '../../../api/types';
import { DRAFTS_TEXTS } from '../constants/texts';

/** Wait after the last key of a search before asking the API, in milliseconds. */
export const SEARCH_DELAY_MS = 300;

/** Orders of the list, as the Drafts mockup names them. */
export const DRAFT_SORT_OPTIONS: readonly SegmentedOption<PostSort>[] = [
  { value: 'updated', label: DRAFTS_TEXTS.sortUpdated },
  { value: 'scheduled', label: DRAFTS_TEXTS.sortScheduled },
];

/** Order of the list when the page opens. */
export const DEFAULT_DRAFT_SORT: PostSort = 'updated';

/** Id of the search field, which its label names. */
export const SEARCH_FIELD_ID = 'draft-search';

/** Opacity of the list while a new search or order loads. */
export const UPDATING_OPACITY = '0.6';
