import { useQuery } from '@tanstack/react-query';

import { accountsQueryOptions } from '../../../../api/accounts';
import type { PostResponse } from '../../../../api/types';
import { useHasSession } from '../../../../hooks/useHasSession/useHasSession';
import { FullPreview } from '../../../compose/ComposePage/FullPreview/FullPreview';
import { getChosenAccounts } from '../../../compose/utils/accounts';
import { CALENDAR_TEXTS } from '../../constants/texts';

/** Props of {@link PostPreview}. */
export interface PostPreviewProps {
  /**
   * Whether the preview is open, over the whole window.
   *
   * @default false
   */
  open?: boolean;
  /** Called by « Retour au calendrier » or Escape. */
  onClose?: () => void;
  /** The post to show, as the API gives it; an empty post without one. */
  post?: PostResponse;
  /** Its planned day on the clock of the user, `YYYY-MM-DD`; empty by default. */
  date?: string;
  /** Its planned time on the clock of the user, `HH:MM`; empty by default. */
  time?: string;
}

/**
 * Full preview of a post of the calendar, « Voir l’aperçu » of the CalendarWeek mockup: the
 * FullPreview of the editor, with the post as it goes out on each of its accounts, at its planned
 * moment, and « Retour au calendrier » in place of the way back to the editor. It shows no
 * primary action: the post is changed in the editor, by « Modifier ».
 *
 * The accounts come from the workspace, in its order; an account removed since is left out.
 */
export function PostPreview({
  open = false,
  onClose,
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
      backLabel={CALENDAR_TEXTS.backToCalendar}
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
