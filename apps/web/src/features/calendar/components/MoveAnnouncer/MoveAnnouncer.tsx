import { visuallyHidden } from '@fanal/ui';

/** Props of {@link MoveAnnouncer}. */
export interface MoveAnnouncerProps {
  /** What to say, empty by default. A new text is read out once. */
  message?: string;
}

/**
 * Says the steps of a drag to screen readers: the post held, the day aimed at, a day refused, the
 * drag given up. The result is said by its toast, in another area.
 */
export function MoveAnnouncer({ message = '' }: MoveAnnouncerProps) {
  return (
    <p aria-live="polite" aria-atomic="true" className={visuallyHidden}>
      {message}
    </p>
  );
}
