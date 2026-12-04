import { useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect } from 'react';
import { useStore } from 'zustand';

import { isMissingPostError, postQueryOptions } from '../../../../../api/posts';
import { sessionStore } from '../../../../../api/session/store';
import { useCanWritePosts } from '../../../../../hooks/useCanWritePosts/useCanWritePosts';
import { useHasSession } from '../../../../../hooks/useHasSession/useHasSession';
import { useUserTimeZone } from '../../../../../hooks/useUserTimeZone/useUserTimeZone';
import { composeDraftStore } from '../../../store/composeDraftStore';
import type { ComposeDraft } from '../../../store/types';
import { fitsNewPost, isDraftOfScreen, isEditablePost, toResumedPost } from './utils';

/** Parameters of {@link useComposeDraft}. */
export interface UseComposeDraftParams {
  /** Id of the post of the address, `/publier/$postId`; left out for a new post. */
  postId?: string;
}

/** What {@link useComposeDraft} gives the editor. */
export interface UseComposeDraftResult {
  /** Draft that the editor shows, or `null` while it starts or the post loads. */
  draft: ComposeDraft | null;
  /** Whether the user may change it: not for a viewer, nor for a post that left the drafts. */
  isEditable: boolean;
  /** Whether the post of the address does not exist, or belongs to another workspace. */
  isMissing: boolean;
}

/**
 * Gives the editor its draft. A new post goes on with the text that the user left unsaved on
 * this tab, or starts empty. A saved post goes on with the draft in progress when it is about
 * that post, so changes not yet saved survive a change of screen; otherwise it starts from the
 * post that the API gives.
 *
 * @param params The post of the address.
 * @returns The draft, whether it may change, and whether the post is missing.
 */
export function useComposeDraft({ postId }: UseComposeDraftParams = {}): UseComposeDraftResult {
  const ownerId = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.user.id,
  );
  const hasSession = useHasSession();
  const canWrite = useCanWritePosts();
  const timeZone = useUserTimeZone();
  const draft = useStore(composeDraftStore, (state) => state.draft);
  const isSavedPost = postId !== undefined;
  const postQuery = useQuery({
    ...postQueryOptions(postId ?? ''),
    enabled: isSavedPost && hasSession,
  });
  const post = postQuery.data;

  // Once per opening of a new post, before it shows: a draft saved meanwhile stays in the drafts,
  // and the one that the autosave writes on this screen stays on it. A draft forgotten on this
  // screen, once sent out, gives way to an empty one.
  const hasDraft = draft !== null;
  useLayoutEffect(() => {
    const isNewPost = !isSavedPost && ownerId !== undefined;
    if (!isNewPost) {
      return;
    }
    const { draft: current, startDraft } = composeDraftStore.getState();
    if (!fitsNewPost({ draft: current, ownerId })) {
      startDraft({ ownerId });
    }
  }, [isSavedPost, ownerId, hasDraft]);

  // A saved post resumes once loaded, and again once its draft is sent and forgotten: it then
  // shows as it left the drafts.
  useEffect(() => {
    const isPostToResume = isSavedPost && ownerId !== undefined && post !== undefined;
    if (!isPostToResume) {
      return;
    }
    const { draft: current, startDraft } = composeDraftStore.getState();
    if (!isDraftOfScreen({ draft: current, ownerId, postId })) {
      startDraft({ ownerId, post: toResumedPost({ post, timeZone }) });
    }
  }, [isSavedPost, ownerId, postId, post, timeZone, hasDraft]);

  const isShown = isDraftOfScreen({ draft, ownerId, postId });
  const isMissing = isMissingPostError(postQuery.error);

  return {
    draft: isShown ? draft : null,
    isEditable: canWrite && isEditablePost(post),
    isMissing,
  };
}
