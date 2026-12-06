import { useParams } from '@tanstack/react-router';

import { AccessDeniedPage } from '../../../components/AccessDeniedPage/AccessDeniedPage';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { ComposePage } from '../ComposePage/ComposePage';
import { useEditorKey } from './hooks/useEditorKey/useEditorKey';

/**
 * Page of `/publier`, which creates a post, and of `/publier/:postId`, which opens a saved one:
 * the editor, or, for a new post, the access denied screen of the AccessDenied mockup when the
 * role of the member writes no post, a viewer's. The screen shows in the layout of the app, whose
 * sidebar marks « Publications » current, as on the editor. A viewer reads a saved post in the
 * editor without changing it.
 *
 * Both routes render this same component, so that React keeps the editor mounted when the
 * autosave gives a new draft its address: the text box keeps its focus, and a post sent at that
 * moment keeps its confirmation dialog. Any other post opens in a fresh editor.
 */
export function ComposeRoute() {
  const { postId } = useParams({ strict: false });
  const canWritePosts = useCanWritePosts();
  const editorKey = useEditorKey({ postId });
  const isSavedPost = postId !== undefined;
  return canWritePosts || isSavedPost ? <ComposePage key={editorKey} /> : <AccessDeniedPage />;
}
