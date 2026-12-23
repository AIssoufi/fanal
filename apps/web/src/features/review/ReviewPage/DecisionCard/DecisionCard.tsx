import { Button, Callout, Card, TextArea } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { REVIEW_COMMENT_MAX_LENGTH } from '../../../../constants/reviews';
import { useFocusWhen } from '../../../../hooks/useFocusWhen/useFocusWhen';
import { CANCEL_TEXTS, REVIEW_TEXTS } from '../../constants/texts';
import type { CancelRefusal, ReviewVerdict } from '../../types';
import {
  getCommentHint,
  getCommentLabel,
  getDecisionTexts,
  getMissingCommentText,
} from '../../utils/decision';
import { DASHBOARD_LINK_CLASS_NAME, SECONDARY_LINK_CLASS_NAME } from './constants';
import * as styles from './DecisionCard.css';

/** Props of {@link DecisionCard}. */
export interface DecisionCardProps {
  /**
   * First name of the member who submitted the post, such as "Hugo"; none once they deleted their
   * account: the card then names no one, and tells that no one receives an e-mail.
   */
  firstName?: string;
  /** When the post goes out, such as « le jeudi 10 décembre à 09 h 30 », once approved. */
  plannedOn?: string;
  /** Decision that the API took, which the card then tells; the form until one. */
  verdict?: ReviewVerdict;
  /**
   * Whether a decision is on its way: the buttons wait.
   *
   * @default false
   */
  isDeciding?: boolean;
  /**
   * Whether the API refused the comment, which the card then asks again.
   *
   * @default false
   */
  isCommentRefused?: boolean;
  /** Called by « Valider et programmer », with the comment as typed. */
  onApprove?: (comment: string) => void;
  /** Called by « Demander des modifications » with a comment, never a blank one. */
  onRequestChanges?: (comment: string) => void;
  /**
   * Whether the admin may still cancel the decision told, as `can_cancel_decision` of the
   * history says: « Annuler ma décision » then follows the link to the dashboard.
   *
   * @default false
   */
  canCancel?: boolean;
  /**
   * Whether the cancellation is on its way: the button reads « Annulation… » and waits.
   *
   * @default false
   */
  isCancelling?: boolean;
  /**
   * Why the cancellation came too late, which the box « Trop tard pour annuler » tells in place
   * of what happens next; none until the API refuses it.
   */
  refusal?: CancelRefusal;
  /** Id of the post, which « Voir la publication » opens once its planned date passed. */
  postId?: string;
  /**
   * Whether the form comes back after a cancelled decision: the focus then moves to its title.
   *
   * @default false
   */
  isReopened?: boolean;
  /**
   * Whether the decision told was taken before the screen opened, as the history gives it: the
   * card tells it without moving the focus, which stays where the page put it.
   *
   * @default false
   */
  isSaved?: boolean;
  /** Called by « Annuler ma décision ». */
  onCancel?: () => void;
}

/** Props of {@link CancelRefusalBox}. */
interface CancelRefusalBoxProps {
  /** Why the cancellation came too late. */
  refusal: CancelRefusal;
  /** Id of the post, which « Voir la publication » opens once its planned date passed. */
  postId: string;
}

/**
 * « Trop tard pour annuler » of the ReviewUndo mockup, with the way out: « Voir la publication »
 * once the planned date passed, « Retour au tableau de bord » otherwise or without the id of the
 * post. The way out takes the focus, which « Annuler ma décision » held before it left. The
 * refusal is required: the card renders this box only once the API refused.
 */
function CancelRefusalBox({ refusal, postId }: CancelRefusalBoxProps) {
  const wayOutRef = useFocusWhen<HTMLAnchorElement>(true);
  const showsPost = refusal.isPastDate && postId !== '';
  return (
    <>
      <Callout tone="danger" title={CANCEL_TEXTS.tooLate} message={refusal.text} />
      {showsPost ? (
        <Link
          ref={wayOutRef}
          to="/publier/$postId"
          params={{ postId }}
          className={SECONDARY_LINK_CLASS_NAME}
        >
          {CANCEL_TEXTS.viewPost}
        </Link>
      ) : (
        <Link ref={wayOutRef} to="/" className={SECONDARY_LINK_CLASS_NAME}>
          {REVIEW_TEXTS.backToDashboard}
        </Link>
      )}
    </>
  );
}

/**
 * Decision of an admin on a post that waits for a review, from the Review mockup: « Votre
 * décision » with a comment for the member who submitted it, « Valider et programmer » and
 * « Demander des modifications », which asks a comment first and puts the focus on it. Once the
 * API took the decision, the card tells it, then leads back to the dashboard; the focus moves to
 * its title, unless the decision was taken before the screen opened.
 *
 * From the ReviewUndo mockup, the admin who decided may then « Annuler ma décision », which reads
 * « Annulation… » while it waits; once cancelled, the parent gives a new card, empty, whose title
 * takes the focus. When it is too late, « Trop tard pour annuler » tells why.
 */
export function DecisionCard({
  firstName,
  plannedOn,
  verdict,
  isDeciding = false,
  isCommentRefused = false,
  onApprove,
  onRequestChanges,
  canCancel = false,
  isCancelling = false,
  refusal,
  postId = '',
  isReopened = false,
  isSaved = false,
  onCancel,
}: DecisionCardProps) {
  const [comment, setComment] = useState('');
  const [isCommentAsked, setIsCommentAsked] = useState(false);
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const isDecided = verdict !== undefined;
  const titleRef = useFocusWhen<HTMLHeadingElement>(isDecided && !isSaved);
  const formTitleRef = useFocusWhen<HTMLHeadingElement>(isReopened && !isDecided);

  if (isDecided) {
    const { title, text } = getDecisionTexts({ verdict, firstName, plannedOn });
    return (
      <Card className={styles.card}>
        <h2 ref={titleRef} tabIndex={-1} className={styles.title}>
          {title}
        </h2>
        {refusal ? (
          <CancelRefusalBox refusal={refusal} postId={postId} />
        ) : (
          <>
            <p className={styles.text}>{text}</p>
            <Link to="/" className={DASHBOARD_LINK_CLASS_NAME}>
              {REVIEW_TEXTS.backToDashboard}
            </Link>
            {canCancel && (
              <Button variant="ghost" icon="undo" isLoading={isCancelling} onClick={onCancel}>
                {isCancelling ? CANCEL_TEXTS.cancelling : CANCEL_TEXTS.cancel}
              </Button>
            )}
          </>
        )}
      </Card>
    );
  }

  const isBlank = comment.trim() === '';
  const showsMissingComment = (isCommentAsked && isBlank) || isCommentRefused;

  /** Asks for changes with the comment, or asks for the comment first. */
  function handleRequestChanges() {
    if (isBlank) {
      setIsCommentAsked(true);
      commentRef.current?.focus();
      return;
    }
    onRequestChanges?.(comment);
  }

  return (
    <Card className={styles.card}>
      <h2 ref={formTitleRef} tabIndex={-1} className={styles.title}>
        {REVIEW_TEXTS.decision}
      </h2>
      <TextArea
        ref={commentRef}
        label={getCommentLabel(firstName)}
        hint={getCommentHint(firstName)}
        placeholder={REVIEW_TEXTS.commentPlaceholder}
        rows={4}
        maxLength={REVIEW_COMMENT_MAX_LENGTH}
        value={comment}
        onChange={(event) => {
          setComment(event.target.value);
        }}
        error={showsMissingComment ? getMissingCommentText(firstName) : undefined}
      />
      <Button variant="primary" disabled={isDeciding} onClick={() => onApprove?.(comment)}>
        {REVIEW_TEXTS.approve}
      </Button>
      <Button disabled={isDeciding} onClick={handleRequestChanges}>
        {REVIEW_TEXTS.requestChanges}
      </Button>
    </Card>
  );
}
