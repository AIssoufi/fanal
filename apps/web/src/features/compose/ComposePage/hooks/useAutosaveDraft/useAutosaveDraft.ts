import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';

import { POSTS_QUERY_KEY } from '../../../../../api/constants';
import { postQueryOptions } from '../../../../../api/posts';
import type { PostResponse } from '../../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../../constants/locale';
import { useToast } from '../../../../../hooks/useToast/useToast';
import { DRAFT_TOASTS } from '../../../constants/texts';
import { composeDraftStore } from '../../../store/composeDraftStore';
import { hasUnsavedChanges, saveDraft } from '../../../utils/saving';
import { AUTOSAVE_DELAY_MS, AUTOSAVE_SCOPE_ID } from './constants';

/** Parameters of {@link useAutosaveDraft}. */
export interface UseAutosaveDraftParams {
  /**
   * Whether the draft may be saved: `false` for a viewer, or a post that left the drafts.
   *
   * @default true
   */
  enabled?: boolean;
  /** Called with the id of the post once the autosave wrote a new draft, to show its address. */
  onCreated?: (postId: string) => void;
  /**
   * IANA time zone of the user, the clock of the planned date.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
}

/** What {@link useAutosaveDraft} gives the editor. */
export interface UseAutosaveDraftResult {
  /**
   * Saves the draft at once, after any saving in progress, as the user leaves the editor.
   * Resolves `true` once the API saved it, `false` when it failed, which a toast tells.
   */
  saveNow: () => Promise<boolean>;
  /** Whether a saving is in progress, or waits for the network. */
  isSaving: boolean;
}

/** Variables of one saving. */
interface SavingVariables {
  /** Whether the user leaves the editor with this saving: a new draft then keeps no address. */
  leaving: boolean;
}

/** What one saving gives back. */
interface SavingResult {
  /** Post that the API saved, or `null` when nothing was left to send. */
  post: PostResponse | null;
  /** Revision of the draft that the saving sent. */
  revision: number;
  /** Whether the saving wrote a new draft. */
  created: boolean;
}

/**
 * Saves the draft in progress on its own: one second after the last change of the text, the
 * accounts, the planned date or the repetition, it writes the draft (`POST /posts`), then changes
 * it (`PATCH /posts/{post_id}`). Choosing a mode sends nothing: the API does not keep it. The
 * savings run one after the other and read the draft when they leave, so a quick change never
 * writes two drafts. While offline they wait for the network. A failure shows the toast
 * "Impossible d’enregistrer le brouillon." with "Réessayer", and the autosave waits for the next
 * change rather than trying again by itself.
 *
 * @param params Whether the draft may be saved, and what to do once it is written.
 * @returns How to save at once, and whether a saving is in progress.
 */
export function useAutosaveDraft({
  enabled = true,
  onCreated,
  timeZone = DEFAULT_TIME_ZONE,
}: UseAutosaveDraftParams = {}): UseAutosaveDraftResult {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const draft = useStore(composeDraftStore, (state) => state.draft);
  const [failedRevision, setFailedRevision] = useState<number | null>(null);
  const attemptedRevision = useRef(0);
  const onCreatedRef = useRef(onCreated);

  useEffect(() => {
    onCreatedRef.current = onCreated;
  }, [onCreated]);

  const { mutate, mutateAsync, isPending } = useMutation<SavingResult, Error, SavingVariables>({
    scope: { id: AUTOSAVE_SCOPE_ID },
    mutationFn: async () => {
      const current = composeDraftStore.getState().draft;
      const revision = current?.revision ?? 0;
      attemptedRevision.current = revision;
      if (!current || !hasUnsavedChanges(current)) {
        return { post: null, revision, created: false };
      }
      const post = await saveDraft({ draft: current, timeZone });
      return { post, revision, created: current.postId === null };
    },
    onSuccess: ({ post, revision, created }, { leaving }) => {
      setFailedRevision(null);
      if (!post) {
        return;
      }
      composeDraftStore.getState().markSaved({ postId: post.id, revision });
      if (created) {
        void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
      }
      queryClient.setQueryData(postQueryOptions(post.id).queryKey, post);
      if (created && !leaving) {
        onCreatedRef.current?.(post.id);
      }
    },
    onError: () => {
      setFailedRevision(attemptedRevision.current);
      showToast({
        tone: 'error',
        message: DRAFT_TOASTS.failed,
        actionLabel: DRAFT_TOASTS.retry,
        onAction: () => {
          mutate({ leaving: false });
        },
      });
    },
  });

  const revision = draft?.revision;
  const hasFailedOnThisRevision = revision !== undefined && revision === failedRevision;
  const hasChangesToSend = draft !== null && draft.revision > draft.savedRevision;
  const shouldAutosave = enabled && hasChangesToSend && !hasFailedOnThisRevision && !isPending;

  useEffect(() => {
    if (!shouldAutosave) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      mutate({ leaving: false });
    }, AUTOSAVE_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [shouldAutosave, revision, mutate]);

  const saveNow = useCallback(async () => {
    try {
      await mutateAsync({ leaving: true });
      return true;
    } catch {
      return false;
    }
  }, [mutateAsync]);

  return { saveNow, isSaving: isPending };
}
