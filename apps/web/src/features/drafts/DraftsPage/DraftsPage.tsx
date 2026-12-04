import { buttonRecipe } from '@fanal/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useRef } from 'react';

import { draftsQueryOptions } from '../../../api/posts';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { DRAFTS_TEXTS } from '../constants/texts';
import { formatDraftCount } from '../utils/labels';
import { DeleteDraftDialog } from './DeleteDraftDialog/DeleteDraftDialog';
import { DraftCard } from './DraftCard/DraftCard';
import * as styles from './DraftsPage.css';
import { DraftsToolbar } from './DraftsToolbar/DraftsToolbar';
import { useDeleteDraft } from './hooks/useDeleteDraft/useDeleteDraft';
import { useDraftFilters } from './hooks/useDraftFilters/useDraftFilters';

/** Class of the "Nouvelle publication" link, drawn as the primary button of the mockup. */
const NEW_POST_CLASS_NAME = buttonRecipe({ variant: 'primary' });

/**
 * Drafts screen, from the Drafts and DeleteDraft mockups: the drafts of the workspace, searched by
 * title or text and sorted by change or planned date, each one to resume in the editor or to
 * delete after a confirmation. A new search or order keeps the current list on screen, dimmed,
 * until the API answers. Viewers read the drafts without the buttons that change them.
 *
 * The route loads the first list before the page shows. A read that fails on a server error shows
 * the server error page, whose "Réessayer" reads the list again; while the session expired dialog
 * is open, the page waits without a list, then reads it once the user signs in again.
 */
export function DraftsPage() {
  useDocumentTitle(PAGES.drafts.documentTitle);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const filters = useDraftFilters();
  const hasSession = useHasSession();
  const { data, isPlaceholderData } = useQuery({
    ...draftsQueryOptions({ query: filters.query, sort: filters.sort }),
    placeholderData: keepPreviousData,
    enabled: hasSession,
  });
  const timeZone = useUserTimeZone();
  const canEdit = useCanWritePosts();
  const deletion = useDeleteDraft({ onDeleted: () => titleRef.current?.focus() });
  const drafts = data?.items;
  const now = new Date();

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow={DRAFTS_TEXTS.eyebrow}
        title={PAGES.drafts.title}
        titleRef={titleRef}
        actions={
          canEdit && (
            <Link to="/publier" className={NEW_POST_CLASS_NAME}>
              {DRAFTS_TEXTS.newPost}
            </Link>
          )
        }
      />
      <DraftsToolbar
        search={filters.search}
        onSearchChange={filters.setSearch}
        sort={filters.sort}
        onSortChange={filters.setSort}
      />
      <p role="status" className={styles.count}>
        {drafts && formatDraftCount(drafts.length)}
      </p>
      {drafts && drafts.length > 0 && (
        <ul className={styles.list} aria-busy={isPlaceholderData}>
          {drafts.map((draft) => (
            <DraftCard
              key={draft.id}
              draft={draft}
              timeZone={timeZone}
              now={now}
              canEdit={canEdit}
              onDelete={deletion.askToDelete}
            />
          ))}
        </ul>
      )}
      {drafts?.length === 0 && <p className={styles.empty}>{DRAFTS_TEXTS.noMatch}</p>}
      <DeleteDraftDialog
        draft={deletion.draft}
        onKeep={deletion.keep}
        onConfirm={() => void deletion.confirm()}
        isDeleting={deletion.isDeleting}
      />
    </div>
  );
}
