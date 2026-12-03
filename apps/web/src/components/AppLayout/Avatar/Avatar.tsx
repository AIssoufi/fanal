import { avatarRecipe } from './Avatar.css';
import { getInitials } from './utils';

/** Props of {@link Avatar}. */
export interface AvatarProps {
  /** Name whose initials are shown, such as "Maison Lumen". */
  name?: string;
  /**
   * Size of the circle: `md` (36 px) or `lg` (44 px). An unknown size renders `md`.
   *
   * @default 'md'
   */
  size?: 'md' | 'lg';
  /** Class added to the circle. */
  className?: string;
}

/**
 * Initials of a person or a workspace in a circle. Decorative: the name it stands for is written
 * next to it or names the link around it. Renders nothing for a name without initials.
 */
export function Avatar({ name, size = 'md', className }: AvatarProps) {
  const initials = getInitials(name);
  if (initials === '') {
    return null;
  }

  const classNames = [avatarRecipe({ size }), className].filter(Boolean).join(' ');
  return (
    <span aria-hidden="true" className={classNames}>
      {initials}
    </span>
  );
}
