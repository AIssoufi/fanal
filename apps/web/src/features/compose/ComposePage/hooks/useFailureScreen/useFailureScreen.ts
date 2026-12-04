import { useCallback, useState } from 'react';

import type { PostResponse } from '../../../../../api/types';

/** What {@link useFailureScreen} gives the editor. */
export interface UseFailureScreenResult {
  /** Whether the failure screen shows over the editor. */
  isOpen: boolean;
  /** Closes the failure screen, until another failed post opens. */
  close: () => void;
}

/** Failure screen of a post: the post it opened on, and whether the user closed it. */
interface ScreenState {
  /** Id of the post that the screen opened on. */
  postId: string;
  /** Whether the user closed it. */
  isClosed: boolean;
}

/**
 * Opens the failure screen over the editor when the post of the address has failed, as the
 * link of the e-mail of a failure leads there. It stays open while the post is sent again or
 * published, until the user closes it or changes the post.
 *
 * @param post Post of the address, once loaded.
 * @returns Whether the screen is open, and how to close it.
 */
export function useFailureScreen(post: PostResponse | undefined): UseFailureScreenResult {
  const [screen, setScreen] = useState<ScreenState | null>(null);
  const isNewFailure = post?.status === 'failed' && screen?.postId !== post.id;
  if (isNewFailure) {
    setScreen({ postId: post.id, isClosed: false });
  }

  const close = useCallback(() => {
    setScreen((current) => (current ? { ...current, isClosed: true } : current));
  }, []);

  const isScreenOfPost = screen !== null && screen.postId === post?.id;
  return { isOpen: isScreenOfPost && !screen.isClosed, close };
}
