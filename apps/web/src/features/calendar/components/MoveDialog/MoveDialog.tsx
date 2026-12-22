import { Button, Callout, Dialog, Icon } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';
import { type SubmitEvent, useEffect, useId, useState } from 'react';

import { accountsQueryOptions } from '../../../../api/accounts';
import type { PostResponse } from '../../../../api/types';
import { PlannedDateFields } from '../../../../components/PlannedDateFields/PlannedDateFields';
import { useFocusRequest } from '../../../../hooks/useFocusRequest/useFocusRequest';
import { useFocusWhen } from '../../../../hooks/useFocusWhen/useFocusWhen';
import { useMediaQuery } from '../../../../hooks/useMediaQuery/useMediaQuery';
import { useUserTimeZone } from '../../../../hooks/useUserTimeZone/useUserTimeZone';
import { phoneSheet } from '../../../../styles/dialogs.css';
import { TOUCH_MEDIA } from '../../../../styles/media';
import { hiddenOnPhone } from '../../../../styles/visibility.css';
import { toZonedDateTime, type ZonedDateTime } from '../../../../utils/timeZones';
import { PUBLISH_ISSUE_TEXTS } from '../../../compose/constants/texts';
import { getUsualSlots } from '../../../compose/utils/slots';
import { MOVE_TEXTS } from '../../constants/moveTexts';
import type { MoveOpening } from '../../hooks/useMoveOpening/useMoveOpening';
import { useMovePost } from '../../hooks/useMovePost/useMovePost';
import { getToday } from '../../utils/days';
import { checkMoveDate } from '../../utils/move';
import { describeChosenDate, describePlannedDate } from '../../utils/moveSentences';
import * as styles from './MoveDialog.css';

/** Props of {@link MoveDialog}. */
export interface MoveDialogProps {
  /** The opening of the dialog, with its post; nothing renders without one. */
  opening?: MoveOpening;
  /** Called when the dialog should close: a move saved or refused for good, or the user's choice. */
  onClose?: () => void;
  /** Called with the post once moved, at its new date. */
  onMoved?: (post: PostResponse) => void;
}

/**
 * « Déplacer la publication », from the design package of 22 December 2026: the move of a post
 * without dragging it. It opens on the date of the post, the focus on « Date », with the fields of
 * « Programmer » and a line that says the date chosen, or that the rest of a daily series follows.
 *
 * After a drop that needs another time, it opens on the day aimed at, at the time of the post, the
 * focus on « Heure », with the error of a past date when that time has passed.
 *
 * When the main pointer is a finger, the focus goes to the title instead: on an iPhone, the focus on
 * a date or time field opens the picker of the system at once, which hides the panel. The same holds
 * after such a drop.
 *
 * A date that is missing or past shows its error, and no request leaves. A request that fails keeps
 * the dialog open with what was typed, its notice and « Réessayer ». The same date as before closes
 * the dialog, without request. On a phone, it is a panel at the bottom of the screen.
 */
export function MoveDialog({ opening, onClose, onMoved }: MoveDialogProps) {
  if (!opening) {
    return null;
  }
  return (
    <MoveDialogOpening
      key={opening.id}
      post={opening.post}
      aimedDate={opening.aimedDate}
      isTimeAhead={opening.isTimeAhead}
      isOpen={opening.isOpen}
      onClose={onClose}
      onMoved={onMoved}
    />
  );
}

/** Props of {@link MoveDialogOpening}. */
interface MoveDialogOpeningProps extends Pick<MoveDialogProps, 'onClose' | 'onMoved'> {
  /** The post to move. */
  post: PostResponse;
  /** Day aimed at by a drop that needs another time; none by default. */
  aimedDate?: string;
  /**
   * Whether the time of the post is still ahead on the day aimed at.
   *
   * @default false
   */
  isTimeAhead?: boolean;
  /** Whether the dialog is open. */
  isOpen: boolean;
}

/** Fields of a post without a date, which the calendar never shows. */
const NO_DATE: ZonedDateTime = { date: '', time: '' };

/**
 * One opening of the dialog, which starts from the date of its post. It stays, closed, until the
 * next opening, so that the browser gives the focus back to the button that opened it.
 */
function MoveDialogOpening({
  post,
  aimedDate,
  isTimeAhead = false,
  isOpen,
  onClose,
  onMoved,
}: MoveDialogOpeningProps) {
  const formId = useId();
  const timeZone = useUserTimeZone();
  const planned = toZonedDateTime({ value: post.scheduled_at, timeZone }) ?? NO_DATE;
  const isTimeAsked = aimedDate !== undefined;
  const isTimePast = isTimeAsked && !isTimeAhead;
  const [chosen, setChosen] = useState({ ...planned, date: aimedDate ?? planned.date });
  const [issue, setIssue] = useState<'missing' | 'past' | undefined>(
    isTimePast ? 'past' : undefined,
  );
  const [hasFailed, setHasFailed] = useState(false);
  const { move, isMoving } = useMovePost();
  const isTouch = useMediaQuery(TOUCH_MEDIA);
  // Kept for the whole opening: a mouse plugged in meanwhile does not move the focus.
  const [isTitleFocused] = useState(isTouch);
  const isDateFocused = !isTitleFocused && !isTimeAsked;
  const isTimeFocused = !isTitleFocused && isTimeAsked;
  const dateRef = useFocusWhen<HTMLInputElement>(isOpen && isDateFocused);
  const { ref: timeRef, requestFocus: focusTime } = useFocusRequest<HTMLInputElement>();
  useEffect(() => {
    if (isOpen && isTimeFocused) {
      focusTime();
    }
  }, [isOpen, isTimeFocused, focusTime]);
  // The usual slots only help: without the accounts, the dialog works as well.
  const { data: accounts } = useQuery({
    ...accountsQueryOptions(),
    enabled: isOpen,
    throwOnError: false,
  });
  const accountIds = new Set(post.targets.map(({ account_id: accountId }) => accountId));
  const slots = getUsualSlots((accounts?.items ?? []).filter(({ id }) => accountIds.has(id)));
  const today = getToday({ now: new Date(), timeZone });
  const isDaily = post.repeat_rule !== null;
  const chosenDate = describeChosenDate({ ...chosen, today, isDaily });

  /**
   * Changes the date chosen, and forgets what was wrong with the one before.
   *
   * @param change The day or the time that the user enters.
   */
  const choose = (change: Partial<ZonedDateTime>) => {
    setChosen((last) => ({ ...last, ...change }));
    setIssue(undefined);
  };

  /**
   * Shows what is wrong with the date, the focus on its field.
   *
   * @param nextIssue What is wrong.
   */
  const refuse = (nextIssue: 'missing' | 'past') => {
    setIssue(nextIssue);
    if (nextIssue === 'missing') {
      dateRef.current?.focus();
    } else {
      focusTime();
    }
  };

  /** Moves the post to the date chosen, unless it is the same, missing or past. */
  const submit = async () => {
    const isSameDate = chosen.date === planned.date && chosen.time === planned.time;
    if (isSameDate) {
      onClose?.();
      return;
    }
    const check = checkMoveDate({ ...chosen, timeZone, now: new Date() });
    if (check.issue !== undefined) {
      setHasFailed(false);
      refuse(check.issue);
      return;
    }
    const outcome = await move({ post, scheduledAt: check.scheduledAt });
    setHasFailed(outcome.kind === 'retry');
    if (outcome.kind === 'retry') {
      return;
    }
    if (outcome.kind === 'past') {
      refuse('past');
      return;
    }
    onClose?.();
    if (outcome.kind === 'moved') {
      onMoved?.(outcome.post);
    }
  };

  /**
   * Submits the form, by its button or by Enter in a field, once at a time.
   *
   * @param event The submission.
   */
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isMoving) {
      void submit();
    }
  };

  const idleLabel = hasFailed ? MOVE_TEXTS.retry : MOVE_TEXTS.move;
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      dismissible={!isMoving}
      focusTitle={isTitleFocused}
      title={MOVE_TEXTS.title}
      description={describePlannedDate({ post, timeZone, today })}
      size="sm"
      className={phoneSheet}
      actions={
        <>
          <Button className={hiddenOnPhone} disabled={isMoving} onClick={onClose}>
            {MOVE_TEXTS.cancel}
          </Button>
          <Button
            variant="primary"
            type="submit"
            form={formId}
            isLoading={isMoving}
            className={styles.submit}
          >
            {isMoving ? MOVE_TEXTS.moving : idleLabel}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate className={styles.form} onSubmit={handleSubmit}>
        <Callout message={hasFailed && !isMoving ? MOVE_TEXTS.failed : undefined} />
        <PlannedDateFields
          layout="stacked"
          date={chosen.date}
          onDateChange={(date) => {
            choose({ date });
          }}
          time={chosen.time}
          onTimeChange={(time) => {
            choose({ time });
          }}
          timeZone={timeZone}
          slots={slots}
          dateRef={dateRef}
          timeRef={timeRef}
          dateError={issue === 'missing' ? PUBLISH_ISSUE_TEXTS.noDate : undefined}
          timeError={issue === 'past' ? PUBLISH_ISSUE_TEXTS.pastDate : undefined}
        />
        {chosenDate !== '' &&
          (isDaily ? (
            <p className={styles.daily}>{chosenDate}</p>
          ) : (
            <p className={styles.chosenDate}>
              <Icon name="clock" className={styles.chosenDateIcon} />
              {chosenDate}
            </p>
          ))}
      </form>
    </Dialog>
  );
}
