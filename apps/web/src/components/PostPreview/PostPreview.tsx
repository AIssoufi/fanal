import { useQuery } from '@tanstack/react-query';

import { accountsQueryOptions } from '../../api/accounts';
import type { PostResponse } from '../../api/types';
import { useHasSession } from '../../hooks/useHasSession/useHasSession';
import { FullPreview } from '../../features/compose/ComposePage/FullPreview/FullPreview';
import { getChosenAccounts } from '../../features/compose/utils/accounts';

/** Props of {@link PostPreview}. */
export interface PostPreviewProps {
  /**
   * Whether the preview is open, over the whole window.
   *
   * @default false
   */
  open?: boolean;
  /** Called by the button that goes back, or Escape. */
  onClose?: () => void;
  /**
   * Label of the button that goes back, to the screen that opened the preview, such as
   * « Retour au calendrier ».
   *
   * @default 'Retour à l’édition', that of the editor
   */
  backLabel?: string;
  /** The post to show, as the API gives it; an empty post without one. */
  post?: PostResponse;
  /** Its planned day on the clock of the user, `YYYY-MM-DD`; empty by default. */
  date?: string;
  /** Its planned time on the clock of the user, `HH:MM`; empty by default. */
  time?: string;
}

/**
 * Full preview of a saved post, « Voir l’aperçu » of the CalendarWeek mockup and « Voir l’aperçu
 * par réseau » of the Review mockup: the FullPreview of the editor, with the post as it goes out
 * on each of its accounts, at its planned moment, and the way back to the screen that opened it,
 * such as « Retour au calendrier ». It shows no primary action: the screen behind keeps them.
 *
 * The accounts come from the workspace, in its order; an account removed since is left out.
 */
export function PostPreview({
  open = false,
  onClose,
  backLabel,
  post,
  date = '',
  time = '',
}: PostPreviewProps) {
  const hasSession = useHasSession();
  const { data } = useQuery({
    ...accountsQueryOptions(),
    enabled: hasSession,
    throwOnError: false,
  });
  const accounts = data?.items ?? [];
  const accountIds = post?.targets.map(({ account_id: accountId }) => accountId) ?? [];
  const threadLength = post?.thread.length ?? 0;

  return (
    <FullPreview
      open={open}
      onClose={onClose}
      backLabel={backLabel}
      body={post?.body}
      messageCount={threadLength + 1}
      accounts={getChosenAccounts({ accounts, accountIds })}
      media={post?.media}
      mode="schedule"
      date={date}
      time={time}
    />
  );
}
