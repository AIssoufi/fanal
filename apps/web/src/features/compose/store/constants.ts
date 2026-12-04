import type { ComposeMode } from './types';

/** Key of the draft in progress in the storage of the tab. */
export const COMPOSE_DRAFT_STORAGE_KEY = 'fanal-compose-draft';

/** Version of the stored draft: a stored draft of another version is dropped. */
export const COMPOSE_DRAFT_STORAGE_VERSION = 4;

/** Mode of a draft that opens, the one the Main mockup shows. */
export const DEFAULT_COMPOSE_MODE: ComposeMode = 'schedule';

/** Time of a draft without a planned date, the one the Main mockup falls back on. */
export const DEFAULT_SCHEDULED_TIME = '09:00';
