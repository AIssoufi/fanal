import { PAGES } from '../../../router/constants';
import type { ComposeKind, ComposeTitles } from '../types';
import { COMPOSE_TEXTS } from './texts';

/**
 * Titles of the page and of the browser tab for each kind of post that the editor shows, as
 * `docs/maquettes/decisions-6-decembre.md` writes them (« Éditeur », then part 7): the tab follows
 * the title of the page.
 */
export const COMPOSE_TITLES: Readonly<Record<ComposeKind, ComposeTitles>> = {
  new: { title: COMPOSE_TEXTS.title, documentTitle: PAGES.compose.documentTitle },
  editDraft: {
    title: COMPOSE_TEXTS.editDraftTitle,
    documentTitle: COMPOSE_TEXTS.editDraftDocumentTitle,
  },
  readOnly: {
    title: COMPOSE_TEXTS.readOnlyTitle,
    documentTitle: COMPOSE_TEXTS.readOnlyDocumentTitle,
  },
};
