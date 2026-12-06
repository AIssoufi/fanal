import { joinClassNames } from '../../utils/classNames';
import * as styles from './Toast.css';
import type { ToastTone } from './types';

/** Props of {@link Toast}. */
export interface ToastProps {
  /** What happened, such as "Brouillon enregistré". */
  message?: string;
  /**
   * Short line above the message, in semibold, such as « Bienvenue dans Maison Lumen »; the message then
   * takes the smaller label text. None by default.
   */
  title?: string;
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
 * Short notice of an action's outcome, with an optional title and action: "Brouillon enregistré ·
 * Annuler", "Impossible d'enregistrer le brouillon. · Réessayer" for an error, or « Bienvenue
 * dans Maison Lumen » above « Vous avez rejoint l’espace… ». Renders nothing without a message.
 */
export function Toast({
  message,
  title,
  tone = 'default',
  actionLabel,
  onAction,
  className,
}: ToastProps) {
  const hasMessage = typeof message === 'string' && message.trim() !== '';
  if (!hasMessage) {
    return null;
  }
  const hasAction = typeof actionLabel === 'string' && actionLabel.trim() !== '';
  const hasTitle = typeof title === 'string' && title.trim() !== '';

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={joinClassNames([styles.toastRecipe({ tone }), className])}
    >
      <span className={styles.dot} aria-hidden="true" />
      {hasTitle ? (
        <span className={styles.texts}>
          <span className={styles.title}>{title}</span>
          <span className={styles.detail}>{message}</span>
        </span>
      ) : (
        <span className={styles.message}>{message}</span>
      )}
      {hasAction && (
        <button type="button" className={styles.action} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
