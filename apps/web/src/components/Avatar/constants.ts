/** Sizes of an avatar: 32, 36, 40 and 44 px. */
export const AVATAR_SIZES = ['sm', 'md', 'list', 'lg'] as const;

/** Size of an avatar. */
export type AvatarSize = (typeof AVATAR_SIZES)[number];

/** Colors of an avatar: the signal of the signed-in user, or the accent tint of the others. */
export const AVATAR_TONES = ['signal', 'tint'] as const;

/** Color of an avatar. */
export type AvatarTone = (typeof AVATAR_TONES)[number];
