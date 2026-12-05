import {
  Button,
  buttonRecipe,
  Dialog,
  Icon,
  NETWORKS,
  NetworkBadge,
  type PillStatus,
  StatusPill,
} from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import type { PostResponse } from '../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { SUBMITTED_TEXTS } from '../../constants/review';
import {
  PUBLISHED_TEXTS,
  SCHEDULE_SWITCH_FAILURES,
  SCHEDULED_TEXTS,
  UNSCHEDULED_TEXTS,
} from '../../constants/texts';
import { formatAccountLabel, getNetworksOf } from '../../utils/accounts';
import { formatScheduledMoment } from '../../utils/schedule';
import type { SentMode } from '../hooks/usePublishPost/usePublishPost';
import {
  type ScheduleSwitchFailure,
  useScheduleSwitch,
} from './hooks/useScheduleSwitch/useScheduleSwitch';
import * as styles from './SentDialog.css';

/** Class of the link of the secondary action, drawn as the secondary button of the kit. */
const SECONDARY_CLASS_NAME = `${buttonRecipe({ variant: 'secondary' })} ${styles.action}`;

/** Class of "Nouvelle publication", drawn as the primary button of the kit. */
const PRIMARY_CLASS_NAME = `${buttonRecipe({ variant: 'primary' })} ${styles.action}`;

/** Props of {@link SentDialog}. */
export interface SentDialogProps {
  /** Post that the API sent out; the dialog stays closed without one. */
  post?: PostResponse;
  /**
   * How the post went out: scheduled, published now, or submitted to the admins.
   *
   * @default 'schedule'
   */
  mode?: SentMode;
  /**
   * IANA time zone of the user, the clock of the planned date.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /** Called when the user closes the dialog, or leaves it through one of its links. */
  onClose?: () => void;
}

/**
 * Gives the message of a failed switch, in the dialog.
 *
 * @param failure Why the switch failed.
 * @returns Its message.
 */
function getSwitchFailureMessage({ action, isRefused }: ScheduleSwitchFailure): string {
  if (action === 'unschedule') {
    return isRefused
      ? SCHEDULE_SWITCH_FAILURES.unscheduleRefused
      : SCHEDULE_SWITCH_FAILURES.unscheduleFailed;
  }
  return isRefused
    ? SCHEDULE_SWITCH_FAILURES.rescheduleRefused
    : SCHEDULE_SWITCH_FAILURES.rescheduleFailed;
}

/**
 * Dialog that follows the sending of a post. "Programmer" opens the one of the Scheduled
 * mockup, under a clock: the planned date, the status, the networks and the start of the text,
 * then "Annuler la programmation", "Voir dans le calendrier" and "Nouvelle publication".
 * "Publier maintenant" opens the one of the Published mockup: each account and "En ligne" under a
 * check mark, then "Voir les statistiques" and "Nouvelle publication". A submission to the admins
 * opens "Publication soumise", under a clock: the card of the post « À valider », then "Voir dans
 * le calendrier" and "Nouvelle publication"; no mockup shows it.
 *
 * "Annuler la programmation" takes the post back to the drafts and turns the dialog into
 * "Remise en brouillon", under a pencil, with a dashed card, "Reprogrammer" and "Voir les
 * brouillons"; "Reprogrammer" schedules it again at its date. The button keeps the focus from one
 * to the other. A failure shows in the dialog, since the page behind it is inert.
 *
 * On a phone, the dialog takes the whole screen, as the final screen of the MobileCompose mockup.
 *
 * Until the real sending of T13, a post published now is only scheduled for the time of the
 * request.
 */
export function SentDialog({
  post,
  mode = 'schedule',
  timeZone = DEFAULT_TIME_ZONE,
  onClose,
}: SentDialogProps) {
  const isScheduled = mode === 'schedule';
  const isSubmitted = mode === 'submit';
  const switcher = useScheduleSwitch(isScheduled ? post : undefined);
  const shown = isScheduled ? switcher.post : post;
  const isUnscheduled = isScheduled && switcher.action === 'reschedule';
  const texts = getSentTexts(mode);
  const { title, subtitle } = isUnscheduled ? UNSCHEDULED_TEXTS : texts;
  const showsCard = isScheduled || isSubmitted;

  return (
    <Dialog
      open={post !== undefined}
      onClose={onClose}
      title={title}
      description={subtitle}
      icon={<SentMark mode={mode} isUnscheduled={isUnscheduled} />}
      className={styles.dialog}
      actions={
        <>
          {isScheduled && (
            <Button
              variant="ghost"
              className={styles.switchButton}
              onClick={() => void switcher.switchSchedule()}
            >
              {isUnscheduled ? UNSCHEDULED_TEXTS.reschedule : SCHEDULED_TEXTS.cancel}
            </Button>
          )}
          <SecondaryLink mode={mode} isUnscheduled={isUnscheduled} onClose={onClose} />
          <Link to="/publier" className={PRIMARY_CLASS_NAME} onClick={onClose}>
            {texts.newPost}
          </Link>
        </>
      }
    >
      {shown && showsCard && (
        <ScheduledPost
          post={shown}
          timeZone={timeZone}
          {...getCardState({ mode, isUnscheduled })}
        />
      )}
      {shown && !showsCard && <PublishedAccounts post={shown} />}
      {switcher.failure && (
        <p role="alert" className={styles.failure}>
          {getSwitchFailureMessage(switcher.failure)}
        </p>
      )}
    </Dialog>
  );
}

/**
 * Gives the texts of the dialog of a post that went out, before any switch.
 *
 * @param mode How the post went out.
 * @returns The texts of the Scheduled or Published mockup, or those of a submission.
 */
function getSentTexts(mode: SentMode) {
  if (mode === 'submit') {
    return SUBMITTED_TEXTS;
  }
  return mode === 'schedule' ? SCHEDULED_TEXTS : PUBLISHED_TEXTS;
}

/** Parameters of {@link getCardState}. */
interface CardStateParams {
  /** How the post went out. */
  mode: SentMode;
  /** Whether "Annuler la programmation" took the scheduled post back to the drafts. */
  isUnscheduled: boolean;
}

/** What the card of the post says: its status and the notice under it. */
interface CardState {
  /** Status of the post in its pill. */
  status: PillStatus;
  /** Notice under the card; none once the post is back in the drafts. */
  notice?: string;
}

/**
 * Gives the status and the notice of the card of a scheduled or submitted post.
 *
 * @param params How the post went out, and whether it is back in the drafts.
 * @returns « Programmée » with the notice of a refusal, « À valider » with the notice of the
 *   decision, or « Brouillon » without notice.
 */
function getCardState({ mode, isUnscheduled }: CardStateParams): CardState {
  if (isUnscheduled) {
    return { status: 'draft' };
  }
  if (mode === 'submit') {
    return { status: 'pending_review', notice: SUBMITTED_TEXTS.notice };
  }
  return { status: 'scheduled', notice: SCHEDULED_TEXTS.notice };
}

/** Props of {@link SentMark} and {@link SecondaryLink}. */
interface SentStateProps {
  /** How the post went out. */
  mode: SentMode;
  /** Whether "Annuler la programmation" took the scheduled post back to the drafts. */
  isUnscheduled: boolean;
}

/**
 * Round mark above the title: a clock for a scheduled or submitted post, a pencil once it is back
 * in the drafts, a check mark for a post published now.
 */
function SentMark({ mode, isUnscheduled }: SentStateProps) {
  if (isUnscheduled) {
    return (
      <span className={`${styles.mark} ${styles.draftMark}`}>
        <Icon name="edit" />
      </span>
    );
  }
  return (
    <span className={styles.mark}>
      <Icon name={mode === 'now' ? 'check' : 'clock'} />
    </span>
  );
}

/** Props of {@link SecondaryLink}. */
interface SecondaryLinkProps extends SentStateProps {
  /** Called when the user leaves the dialog through the link. */
  onClose?: () => void;
}

/**
 * Secondary action of the dialog: "Voir dans le calendrier" for a scheduled or submitted post,
 * "Voir les brouillons" once it is back in the drafts, "Voir les statistiques" for a post
 * published now.
 */
function SecondaryLink({ mode, isUnscheduled, onClose }: SecondaryLinkProps) {
  if (isUnscheduled) {
    return (
      <Link to="/brouillons" className={SECONDARY_CLASS_NAME} onClick={onClose}>
        {UNSCHEDULED_TEXTS.drafts}
      </Link>
    );
  }
  if (mode === 'now') {
    return (
      <Link to="/statistiques" className={SECONDARY_CLASS_NAME} onClick={onClose}>
        {PUBLISHED_TEXTS.stats}
      </Link>
    );
  }
  return (
    <Link to="/calendrier" className={SECONDARY_CLASS_NAME} onClick={onClose}>
      {SCHEDULED_TEXTS.calendar}
    </Link>
  );
}

/** Props of {@link ScheduledPost}. */
interface ScheduledPostProps extends CardState {
  /** Post that the API scheduled or submitted, or took back to the drafts. */
  post: PostResponse;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Card of a scheduled post in the dialog, from the Scheduled mockup, and the notice of a refusal
 * under it. Its status is "Programmée", whether it goes out at its date or now; « À valider »
 * for a post submitted to the admins, with the notice of their decision. Back in the drafts, the
 * card is dashed, its status "Brouillon", and the notice goes away.
 */
function ScheduledPost({ post, timeZone, status, notice }: ScheduledPostProps) {
  const when = formatScheduledMoment({ value: post.scheduled_at, timeZone });
  const isDraft = status === 'draft';

  return (
    <>
      <div className={isDraft ? `${styles.card} ${styles.draftCard}` : styles.card}>
        <div className={styles.cardHead}>
          {when && <span className={styles.when}>{when}</span>}
          <StatusPill status={status} />
        </div>
        <ul className={styles.networks}>
          {getNetworksOf(post.targets).map((network) => (
            <li key={network} className={styles.network}>
              <NetworkBadge network={network} size="sm" />
              {NETWORKS[network].name}
            </li>
          ))}
        </ul>
        <p className={styles.text}>{post.body}</p>
      </div>
      {notice && <p className={styles.notice}>{notice}</p>}
    </>
  );
}

/** Props of {@link PublishedAccounts}. */
interface PublishedAccountsProps {
  /** Post that the API published. */
  post: PostResponse;
}

/**
 * Accounts of a published post in the dialog, from the Published mockup, each "En ligne". An
 * account of X goes by its handle, « X · @maisonlumen », as in the mockup.
 */
function PublishedAccounts({ post }: PublishedAccountsProps) {
  return (
    <ul className={styles.accounts}>
      {post.targets.map((target) => (
        <li key={target.account_id} className={styles.account}>
          <NetworkBadge network={target.network} size="sm" />
          <span className={styles.accountName}>{formatAccountLabel(target)}</span>
          <span className={styles.online}>{PUBLISHED_TEXTS.online}</span>
        </li>
      ))}
    </ul>
  );
}
