import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { POSTS_QUERY_KEY } from '../../../../../api/constants';
import { deletePost } from '../../../../../api/posts';
import type { PostResponse } from '../../../../../api/types';
import { useToast } from '../../../../../hooks/useToast/useToast';
import { DRAFTS_TEXTS } from '../../../constants/texts';
import { DELETION_OUTCOMES, type DeletionOutcome } from './constants';
import { toDeletionOutcome } from './utils';

/** Parameters of {@link useDeleteDraft}. */
export interface UseDeleteDraftParams {
  /** Called once a draft is gone, to put the focus back on the page. */
  onDeleted?: () => void;
}

/** What {@link useDeleteDraft} gives to the Drafts screen. */
export interface DeleteDraft {
  /** Draft whose deletion the dialog asks to confirm, or `undefined` while it is closed. */
  draft: PostResponse | undefined;
  /** Opens the confirmation of the deletion of a draft. */
  askToDelete: (draft: PostResponse) => void;
  /** Closes the confirmation and keeps the draft. */
  keep: () => void;
  /** Deletes the draft of the confirmation, then closes it. */
  confirm: () => Promise<void>;
  /** Whether a deletion is on its way, to disable the buttons that send it. */
  isDeleting: boolean;
}

/**
 * Deletes drafts from the Drafts screen, after the confirmation of the DeleteDraft mockup. Once
 * deleted, a short message tells it and the lists of the posts read the API again, the count of
 * the sidebar included. A draft that another member deleted first counts as deleted; one that
 * left the drafts meanwhile stays, with a message that tells why. When the API cannot be reached,
 * an error toast offers to try again.
 *
 * @param params What to do once a draft is gone.
 * @returns The draft to confirm, and how to ask, keep, confirm and follow the deletion.
 */
export function useDeleteDraft({ onDeleted }: UseDeleteDraftParams = {}): DeleteDraft {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<PostResponse>();
  const [isDeleting, setIsDeleting] = useState(false);

  const remove = useCallback(
    async function removeDraft(target: PostResponse): Promise<void> {
      setIsDeleting(true);
      let outcome: DeletionOutcome = DELETION_OUTCOMES.deleted;
      try {
        await deletePost(target.id);
      } catch (error) {
        outcome = toDeletionOutcome(error);
      }
      setIsDeleting(false);
      setDraft(undefined);
      if (outcome === DELETION_OUTCOMES.failed) {
        showToast({
          tone: 'error',
          message: DRAFTS_TEXTS.serverUnreachable,
          actionLabel: DRAFTS_TEXTS.retry,
          onAction: () => {
            void removeDraft(target);
          },
        });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
      if (outcome === DELETION_OUTCOMES.locked) {
        showToast({ message: DRAFTS_TEXTS.notEditable });
        return;
      }
      showToast({ message: DRAFTS_TEXTS.deleted });
      onDeleted?.();
    },
    [onDeleted, queryClient, showToast],
  );

  const confirm = useCallback(async (): Promise<void> => {
    if (draft) {
      await remove(draft);
    }
  }, [draft, remove]);

  const keep = useCallback(() => {
    setDraft(undefined);
  }, []);

  return { draft, askToDelete: setDraft, keep, confirm, isDeleting };
}
