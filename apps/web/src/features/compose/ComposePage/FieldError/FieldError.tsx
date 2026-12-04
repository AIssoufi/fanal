import * as styles from './FieldError.css';

/** Props of {@link FieldError}. */
export interface FieldErrorProps {
  /** Id of the message, which the field names in its `aria-describedby`. */
  id?: string;
  /** What to do to correct the field; nothing renders without it. */
  message?: string;
}

/**
 * Error under a section of the editor that is not a form field of `@fanal/ui`, such as the chips
 * of "Publier sur" or the text of "Contenu", drawn as the error of a field.
 */
export function FieldError({ id, message }: FieldErrorProps) {
  const hasMessage = message !== undefined && message.trim() !== '';
  if (!hasMessage) {
    return null;
  }
  return (
    <p id={id} className={styles.error}>
      {message}
    </p>
  );
}
