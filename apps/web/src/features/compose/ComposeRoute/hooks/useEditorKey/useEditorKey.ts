import { useState } from 'react';

/** Parameters of {@link useEditorKey}. */
export interface UseEditorKeyParams {
  /** Id of the post of the address, `/publier/$postId`; left out for a new post. */
  postId?: string;
}

/** Post that the editor shows, with the key that React mounts it under. */
interface EditorState {
  /** Id of the post of the address, or `undefined` for a new post. */
  postId: string | undefined;
  /** Key of the editor, which changes when another post opens. */
  key: number;
}

/** Parameters of {@link isSameDraftGoingOn}. */
interface IsSameDraftGoingOnParams {
  /** Id of the post that the editor showed, or `undefined` for a new post. */
  shownPostId: string | undefined;
  /** Id of the post of the new address, or `undefined` for a new post. */
  postId: string | undefined;
}

/**
 * Tells whether the editor goes on as the address changes: only when a new post takes the
 * address of the draft that the autosave just wrote.
 *
 * @param params The post that the editor showed, and the post of the new address.
 * @returns Whether the same editor goes on.
 */
function isSameDraftGoingOn({ shownPostId, postId }: IsSameDraftGoingOnParams): boolean {
  const wasNewPost = shownPostId === undefined;
  const isSavedPost = postId !== undefined;
  return wasNewPost && isSavedPost;
}

/**
 * Gives the key of the editor, which mounts a fresh editor for each post it opens, so that the
 * dialogs, the missing values of a try and the view of the tablet never carry over to another
 * post. The key stays when a new post takes the address of its draft, `/publier` becoming
 * `/publier/$postId` after the first autosave: the text box keeps its focus, and a post sent at
 * that moment keeps its confirmation dialog.
 *
 * @param params The post of the address.
 * @returns The key to mount the editor under.
 */
export function useEditorKey({ postId }: UseEditorKeyParams = {}): number {
  const [editor, setEditor] = useState<EditorState>({ postId, key: 0 });
  if (editor.postId === postId) {
    return editor.key;
  }
  const isSameDraft = isSameDraftGoingOn({ shownPostId: editor.postId, postId });
  const key = isSameDraft ? editor.key : editor.key + 1;
  // The address changed: React renders again at once with the key of the post.
  setEditor({ postId, key });
  return key;
}
