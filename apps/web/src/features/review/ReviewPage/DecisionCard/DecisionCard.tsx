import { Button, buttonRecipe, Card, TextArea } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { REVIEW_COMMENT_MAX_LENGTH } from '../../../../constants/reviews';
import { useFocusWhen } from '../../../../hooks/useFocusWhen/useFocusWhen';
import { REVIEW_TEXTS } from '../../constants/texts';
import type { ReviewVerdict } from '../../types';
import { getCommentLabel, getDecisionTexts, getMissingCommentText } from '../../utils/decision';
import * as styles from './DecisionCard.css';

/** Look of « Retour au tableau de bord », a link with the look of the primary button. */
const DASHBOARD_LINK_CLASS_NAME = buttonRecipe({ variant: 'primary' });

/** Props of {@link DecisionCard}. */
export interface DecisionCardProps {
  /** First name of the member who submitted the post, such as "Hugo"; « l’auteur » without one. */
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
}

/**
 * Decision of an admin on a post that waits for a review, from the Review mockup: « Votre
 * décision » with a comment for the member who submitted it, « Valider et programmer » and
 * « Demander des modifications », which asks a comment first and puts the focus on it. Once the
 * API took the decision, the card tells it, then leads back to the dashboard; the focus moves to
 * its title.
 */
export function DecisionCard({
  firstName,
  plannedOn,
  verdict,
  isDeciding = false,
  isCommentRefused = false,
  onApprove,
  onRequestChanges,
}: DecisionCardProps) {
  const [comment, setComment] = useState('');
  const [isCommentAsked, setIsCommentAsked] = useState(false);
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const titleRef = useFocusWhen<HTMLHeadingElement>(verdict !== undefined);

  if (verdict !== undefined) {
    const { title, text } = getDecisionTexts({ verdict, firstName, plannedOn });
    return (
      <Card className={styles.card}>
        <h2 ref={titleRef} tabIndex={-1} className={styles.title}>
          {title}
        </h2>
        <p className={styles.text}>{text}</p>
        <Link to="/" className={DASHBOARD_LINK_CLASS_NAME}>
          {REVIEW_TEXTS.backToDashboard}
        </Link>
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
    <Card title={REVIEW_TEXTS.decision} className={styles.card}>
      <TextArea
        ref={commentRef}
        label={getCommentLabel(firstName)}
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
