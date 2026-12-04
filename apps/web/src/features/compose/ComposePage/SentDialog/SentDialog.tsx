import { buttonRecipe, Dialog, Icon, NETWORKS, NetworkBadge, StatusPill } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import type { PostResponse } from '../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { PUBLISHED_TEXTS, SCHEDULED_TEXTS } from '../../constants/texts';
import type { SendingMode } from '../../store/types';
import { getNetworksOf } from '../../utils/accounts';
import { formatScheduledMoment } from '../../utils/schedule';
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
   * How the post went out: scheduled, or published now.
   *
   * @default 'schedule'
   */
  mode?: SendingMode;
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
 * Dialog that follows the sending of a post. "Programmer" opens the one of the Scheduled
 * mockup, under a clock: the planned date, the status, the networks and the start of the text, then "Voir dans
 * le calendrier". "Publier maintenant" opens the one of the Published mockup: each account and
 * "En ligne" under a check mark, then "Voir les statistiques". Both end on "Nouvelle publication".
 *
 * Until the real sending of T13, a post published now is only scheduled for the time of the
 * request; "Annuler la programmation" comes with T13 too.
 */
export function SentDialog({
  post,
  mode = 'schedule',
  timeZone = DEFAULT_TIME_ZONE,
  onClose,
}: SentDialogProps) {
  const isScheduled = mode === 'schedule';
  const texts = isScheduled ? SCHEDULED_TEXTS : PUBLISHED_TEXTS;

  return (
    <Dialog
      open={post !== undefined}
      onClose={onClose}
      title={texts.title}
      description={texts.subtitle}
      icon={
        <span className={styles.mark}>
          <Icon name={isScheduled ? 'clock' : 'check'} />
        </span>
      }
      actions={
        <>
          <Link
            to={isScheduled ? '/calendrier' : '/statistiques'}
            className={SECONDARY_CLASS_NAME}
            onClick={onClose}
          >
            {isScheduled ? SCHEDULED_TEXTS.calendar : PUBLISHED_TEXTS.stats}
          </Link>
          <Link to="/publier" className={PRIMARY_CLASS_NAME} onClick={onClose}>
            {texts.newPost}
          </Link>
        </>
      }
    >
      {post && isScheduled && <ScheduledPost post={post} timeZone={timeZone} />}
      {post && !isScheduled && <PublishedAccounts post={post} />}
    </Dialog>
  );
}

/** Props of {@link ScheduledPost}. */
interface ScheduledPostProps {
  /** Post that the API scheduled. */
  post: PostResponse;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Card of a scheduled post in the dialog, from the Scheduled mockup, and the notice of a refusal
 * under it. Its status is "Programmée", whether it goes out at its date or now.
 */
function ScheduledPost({ post, timeZone }: ScheduledPostProps) {
  const when = formatScheduledMoment({ value: post.scheduled_at, timeZone });

  return (
    <>
      <div className={styles.card}>
        <div className={styles.cardHead}>
          {when && <span className={styles.when}>{when}</span>}
          <StatusPill status="scheduled" />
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
      <p className={styles.notice}>{SCHEDULED_TEXTS.notice}</p>
    </>
  );
}

/** Props of {@link PublishedAccounts}. */
interface PublishedAccountsProps {
  /** Post that the API published. */
  post: PostResponse;
}

/** Accounts of a published post in the dialog, from the Published mockup, each "En ligne". */
function PublishedAccounts({ post }: PublishedAccountsProps) {
  return (
    <ul className={styles.accounts}>
      {post.targets.map((target) => (
        <li key={target.account_id} className={styles.account}>
          <NetworkBadge network={target.network} size="sm" />
          <span className={styles.accountName}>
            {NETWORKS[target.network].name} · {target.display_name}
          </span>
          <span className={styles.online}>{PUBLISHED_TEXTS.online}</span>
        </li>
      ))}
    </ul>
  );
}
