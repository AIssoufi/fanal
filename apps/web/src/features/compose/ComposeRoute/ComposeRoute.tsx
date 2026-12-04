import { AccessDeniedPage } from '../../../components/AccessDeniedPage/AccessDeniedPage';
import { useIsViewer } from '../../../hooks/useIsViewer/useIsViewer';
import { ComposePage } from '../ComposePage/ComposePage';

/**
 * Page of `/publier`, which creates a post: the editor, or the access denied screen of the
 * AccessDenied mockup for a viewer, whose role creates no post. The screen shows in the layout of
 * the app, whose sidebar marks « Publications » current, as on the editor. A saved post,
 * `/publier/:postId`, keeps the editor, which a viewer reads without changing.
 */
export function ComposeRoute() {
  const isViewer = useIsViewer();
  return isViewer ? <AccessDeniedPage /> : <ComposePage />;
}
