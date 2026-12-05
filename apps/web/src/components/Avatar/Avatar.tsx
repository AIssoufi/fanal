import { avatarRecipe } from './Avatar.css';
import { AVATAR_SIZES, AVATAR_TONES, type AvatarSize, type AvatarTone } from './constants';
import { getInitials } from './utils';

/** Props of {@link Avatar}. */
export interface AvatarProps {
  /** Name whose initials are shown, such as "Maison Lumen". */
  name?: string;
  /**
   * Size of the circle: `sm` (32 px, for the author of a post to review), `md` (36 px), `list`
   * (40 px, for a row of a list such as a member of the team) or `lg` (44 px). An unknown size
   * renders `md`.
   *
   * @default 'md'
   */
  size?: AvatarSize;
  /**
   * Color of the circle: `signal` for the signed-in user and their workspace, `tint` for the other
   * people, such as the other members of the team. An unknown tone renders `signal`.
   *
   * @default 'signal'
   */
  tone?: AvatarTone;
  /** Class added to the circle. */
  className?: string;
}

/**
 * Initials of a person or a workspace in a circle. Decorative: the name it stands for is written
 * next to it or names the link around it. Renders nothing for a name without initials.
 */
export function Avatar({ name, size = 'md', tone = 'signal', className }: AvatarProps) {
  const initials = getInitials(name);
  if (initials === '') {
    return null;
  }

  const knownSize = AVATAR_SIZES.includes(size) ? size : 'md';
  const knownTone = AVATAR_TONES.includes(tone) ? tone : 'signal';
  const classNames = [avatarRecipe({ size: knownSize, tone: knownTone }), className]
    .filter(Boolean)
    .join(' ');
  return (
    <span aria-hidden="true" className={classNames}>
      {initials}
    </span>
  );
}
