import { Button, buttonRecipe, Dialog, NETWORKS, NetworkBadge } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import type { PostResponse, PostTargetResponse } from '../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { FAILED_POST_ACTION_FAILURES, FAILED_POST_TEXTS } from '../../constants/texts';
import { formatAccountLabel } from '../../utils/accounts';
import {
  type FailureScreenState,
  formatFailureBadge,
  formatPostLine,
  formatTargetMeta,
  formatTriesSummary,
  getFailureScreenState,
  getUnpublishedNetworks,
  listNetworkNames,
} from '../../utils/failedPost';
import * as styles from './FailedPostDialog.css';
import {
  type FailedPostFailure,
  useFailedPostActions,
} from './hooks/useFailedPostActions/useFailedPostActions';

/** Class of "Retour au tableau de bord", drawn as the primary button of the kit. */
const PRIMARY_LINK_CLASS_NAME = `${buttonRecipe({ variant: 'primary' })} ${styles.link}`;

/** Props of {@link FailedPostDialog}. */
export interface FailedPostDialogProps {
  /** Failed post to show; the dialog stays closed without one. */
  post?: PostResponse;
  /**
   * IANA time zone of the user, the clock of the dates and times.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /** Called when the user closes the dialog, with its close button or Escape. */
  onClose?: () => void;
  /** Called once « Modifier pour X » took the post back to the drafts, to change it. */
  onEdited?: () => void;
}

/**
 * Gives the message of a failed action, in the dialog.
 *
 * @param failure Why the action failed.
 * @returns Its message.
 */
function getActionFailureMessage({ action, isRefused }: FailedPostFailure): string {
  if (action === 'retry') {
    return isRefused
      ? FAILED_POST_ACTION_FAILURES.retryRefused
      : FAILED_POST_ACTION_FAILURES.retryFailed;
  }
  return isRefused
    ? FAILED_POST_ACTION_FAILURES.editRefused
    : FAILED_POST_ACTION_FAILURES.editFailed;
}

/**
 * Failure screen of a post, from the PublishFailed mockup: a badge with the number of networks
 * that refused it, a title that names them, the name and the date of the post, then each account
 * with how it went there, the answer of each network that refused it, and how many times Fanal
 * tried. « Réessayer tel quel » sends it again where it failed; « Modifier pour X » takes it back
 * to the drafts, in the editor.
 *
 * Sent again, the post shows « Nouvel essai en cours » until the queue settles it, then « Tout
 * est en ligne » with « Publiée partout », each account that just went out « Publiée à
 * l’instant », and « Retour au tableau de bord ». A failed action shows in the dialog, since the
 * page behind it is inert.
 */
export function FailedPostDialog({
  post,
  timeZone = DEFAULT_TIME_ZONE,
  onClose,
  onEdited,
}: FailedPostDialogProps) {
  const actions = useFailedPostActions({ post, onEdited });
  const shown = actions.post;
  const targets = shown?.targets ?? [];
  const state = shown ? getFailureScreenState(shown.status) : 'failed';
  const networkNames = listNetworkNames(getUnpublishedNetworks(targets));
  const failedCount = targets.filter(({ status }) => status === 'failed').length;
  const title =
    state === 'online'
      ? FAILED_POST_TEXTS.allOnline
      : `${FAILED_POST_TEXTS.failedTitle} ${networkNames}`;
  // Only failed accounts are summed up: none is left once the post is sent again.
  const summary = formatTriesSummary({ targets, timeZone });
  const publishedAtOpening = new Set(
    (post?.targets ?? [])
      .filter(({ status }) => status === 'published')
      .map(({ account_id }) => account_id),
  );

  return (
    <Dialog
      open={post !== undefined}
      onClose={onClose}
      title={title}
      description={shown ? formatPostLine({ post: shown, timeZone }) : undefined}
      icon={<StateBadge state={state} failedCount={failedCount} />}
      actions={
        state === 'failed' ? (
          <>
            <Button onClick={() => void actions.retry()}>{FAILED_POST_TEXTS.retry}</Button>
            <Button variant="primary" onClick={() => void actions.edit()}>
              {`${FAILED_POST_TEXTS.editFor} ${networkNames}`}
            </Button>
          </>
        ) : (
          <Link to="/" className={PRIMARY_LINK_CLASS_NAME}>
            {FAILED_POST_TEXTS.backToDashboard}
          </Link>
        )
      }
    >
      <ul className={styles.targets}>
        {targets.map((target) => (
          <TargetRow
            key={target.account_id}
            target={target}
            isJustPublished={
              target.status === 'published' && !publishedAtOpening.has(target.account_id)
            }
            timeZone={timeZone}
          />
        ))}
      </ul>
      {summary && <p className={styles.summary}>{summary}</p>}
      {actions.failure && (
        <p role="alert" className={styles.actionFailure}>
          {getActionFailureMessage(actions.failure)}
        </p>
      )}
    </Dialog>
  );
}

/** Props of {@link StateBadge}. */
interface StateBadgeProps {
  /** State of the screen. */
  state: FailureScreenState;
  /** Networks that refused the post. */
  failedCount: number;
}

/**
 * Badge above the title: « Échec sur 1 réseau », « Nouvel essai en cours » while the post is
 * sent again, or « Publiée partout ».
 */
function StateBadge({ state, failedCount }: StateBadgeProps) {
  const labels: Record<FailureScreenState, string> = {
    failed: formatFailureBadge(failedCount),
    sendingAgain: FAILED_POST_TEXTS.sendingAgain,
    online: FAILED_POST_TEXTS.publishedEverywhere,
  };
  return <span className={styles.badge[state]}>{labels[state]}</span>;
}

/** Props of {@link TargetRow}. */
interface TargetRowProps {
  /** How the publishing went on the account. */
  target: PostTargetResponse;
  /** Whether it went out since the screen opened. */
  isJustPublished: boolean;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Row of an account: its badge, its name, the line under it and its state, « En ligne » or
 * « Échec ». A failed account shows the answer of its network under it, when it gave one.
 */
function TargetRow({ target, isJustPublished, timeZone }: TargetRowProps) {
  const meta = formatTargetMeta({ target, isJustPublished, timeZone });
  const isFailed = target.status === 'failed';
  const hasAnswer = isFailed && Boolean(target.network_answer);

  return (
    <li className={isFailed ? `${styles.target} ${styles.failedTarget}` : styles.target}>
      <div className={styles.targetHead}>
        <NetworkBadge network={target.network} />
        <div className={styles.targetText}>
          <span className={styles.targetName}>{formatAccountLabel(target)}</span>
          {meta && <span className={styles.targetMeta}>{meta}</span>}
        </div>
        {target.status === 'published' && (
          <span className={styles.state.online}>{FAILED_POST_TEXTS.online}</span>
        )}
        {isFailed && <span className={styles.state.failed}>{FAILED_POST_TEXTS.failed}</span>}
      </div>
      {hasAnswer && (
        <div className={styles.answer}>
          <span className={styles.answerLabel}>
            {`${FAILED_POST_TEXTS.answerOf} ${NETWORKS[target.network].name}`}
          </span>
          <span className={styles.answerText}>{target.network_answer}</span>
        </div>
      )}
    </li>
  );
}
