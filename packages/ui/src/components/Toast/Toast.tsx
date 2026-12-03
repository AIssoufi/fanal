import { joinClassNames } from '../../utils/classNames';
import * as styles from './Toast.css';
import type { ToastTone } from './types';

/** Props of {@link Toast}. */
export interface ToastProps {
  /** What happened, such as "Brouillon enregistré". */
  message?: string;
  /**
   * Tone of the toast: `error` is announced at once (`role="alert"`), the default politely
   * (`role="status"`). An unknown tone renders the default look.
   *
   * @default 'default'
   */
  tone?: ToastTone;
  /** Text of the action, such as "Annuler" or "Réessayer". The action is left out without it. */
  actionLabel?: string;
  /** Called when the user presses the action. */
  onAction?: () => void;
  /** Class added to the toast, to place it. */
  className?: string;
}

/**
 * Short notice of an action's outcome, with an optional action: "Brouillon enregistré ·
 * Annuler", or "Impossible d'enregistrer le brouillon. · Réessayer" for an error. Renders
 * nothing without a message.
 */
export function Toast({ message, tone = 'default', actionLabel, onAction, className }: ToastProps) {
  const hasMessage = typeof message === 'string' && message.trim() !== '';
  if (!hasMessage) {
    return null;
  }
  const hasAction = typeof actionLabel === 'string' && actionLabel.trim() !== '';

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={joinClassNames([styles.toastRecipe({ tone }), className])}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.message}>{message}</span>
      {hasAction && (
        <button type="button" className={styles.action} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
