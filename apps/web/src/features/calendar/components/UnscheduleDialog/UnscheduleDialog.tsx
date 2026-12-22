import { Button, Callout, Dialog } from '@fanal/ui';
import { useState } from 'react';

import type { PostResponse } from '../../../../api/types';
import { useUserTimeZone } from '../../../../hooks/useUserTimeZone/useUserTimeZone';
import { phoneSheet } from '../../../../styles/dialogs.css';
import { UNSCHEDULE_TEXTS } from '../../constants/unscheduleTexts';
import type { MoveOpening } from '../../hooks/useMoveOpening/useMoveOpening';
import { useUnschedulePost } from '../../hooks/useUnschedulePost/useUnschedulePost';
import { getToday } from '../../utils/days';
import { describeUnscheduling } from '../../utils/unscheduleSentences';

/** Props of {@link UnscheduleDialog}. */
export interface UnscheduleDialogProps {
  /** The opening of the dialog, with its post; nothing renders without one. */
  opening?: MoveOpening;
  /** Called when the dialog should close: the post kept, back in the drafts, or already gone. */
  onClose?: () => void;
  /** Called with the post once back in the drafts, after `onClose`. */
  onUnscheduled?: (post: PostResponse) => void;
}

/**
 * « Annuler la programmation ? », from the decision of the designer on issue 219: an alert dialog
 * that asks an editor to confirm, since scheduling the post again needs a new review. « Garder la
 * programmation », the safe choice, takes the focus. Both buttons wait for the request; one that
 * fails keeps the dialog open with its notice. On a phone, it is a panel at the bottom.
 */
export function UnscheduleDialog({ opening, onClose, onUnscheduled }: UnscheduleDialogProps) {
  if (!opening) {
    return null;
  }
  return (
    <UnscheduleDialogOpening
      key={opening.id}
      post={opening.post}
      isOpen={opening.isOpen}
      onClose={onClose}
      onUnscheduled={onUnscheduled}
    />
  );
}

/** Props of {@link UnscheduleDialogOpening}. */
interface UnscheduleDialogOpeningProps extends Pick<
  UnscheduleDialogProps,
  'onClose' | 'onUnscheduled'
> {
  /** The post to take back to the drafts. */
  post: PostResponse;
  /** Whether the dialog is open. */
  isOpen: boolean;
}

/**
 * One opening of the dialog, without the failure of the one before. It stays, closed, until the
 * next opening, so that the browser gives the focus back to the button that opened it.
 */
function UnscheduleDialogOpening({
  post,
  isOpen,
  onClose,
  onUnscheduled,
}: UnscheduleDialogOpeningProps) {
  const timeZone = useUserTimeZone();
  const [hasFailed, setHasFailed] = useState(false);
  const { unschedule, isUnscheduling } = useUnschedulePost();
  const today = getToday({ now: new Date(), timeZone });

  /** Takes the post back to the drafts; only a failure to try again keeps the dialog open. */
  const confirm = async () => {
    setHasFailed(false);
    const outcome = await unschedule(post.id);
    if (outcome.kind === 'retry') {
      setHasFailed(true);
      return;
    }
    onClose?.();
    if (outcome.kind === 'unscheduled') {
      onUnscheduled?.(outcome.post);
    }
  };

  return (
    <Dialog
      open={isOpen}
      alert
      size="sm"
      className={phoneSheet}
      onClose={onClose}
      title={UNSCHEDULE_TEXTS.title}
      description={describeUnscheduling({ post, timeZone, today })}
      actions={
        <>
          <Button onClick={onClose} disabled={isUnscheduling}>
            {UNSCHEDULE_TEXTS.keep}
          </Button>
          <Button
            variant="danger"
            disabled={isUnscheduling}
            onClick={() => {
              void confirm();
            }}
          >
            {UNSCHEDULE_TEXTS.unschedule}
          </Button>
        </>
      }
    >
      {hasFailed && <Callout message={UNSCHEDULE_TEXTS.failed} />}
    </Dialog>
  );
}
