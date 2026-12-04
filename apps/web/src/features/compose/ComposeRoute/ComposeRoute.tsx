import { AccessDeniedPage } from '../../../components/AccessDeniedPage/AccessDeniedPage';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { ComposePage } from '../ComposePage/ComposePage';

/**
 * Page of `/publier`, which creates a post: the editor, or the access denied screen of the
 * AccessDenied mockup for a member whose role writes no post, a viewer. The screen shows in the
 * layout of the app, whose sidebar marks « Publications » current, as on the editor. A saved
 * post, `/publier/:postId`, keeps the editor, which a viewer reads without changing.
 */
export function ComposeRoute() {
  const canWritePosts = useCanWritePosts();
  return canWritePosts ? <ComposePage /> : <AccessDeniedPage />;
}
