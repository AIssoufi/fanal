/** What the interface calls a member who deleted their account, at the start of a line. */
const FORMER_MEMBER = 'Un ancien membre';

/** {@link FORMER_MEMBER} inside a sentence. */
const FORMER_MEMBER_IN_SENTENCE = 'un ancien membre';

/** Spaces between the words of a name. */
const NAME_SEPARATOR = /\s+/u;

/**
 * Gives the first name of a member, as the Review mockup speaks of « Hugo » and the Dashboard
 * mockup greets « Camille ».
 *
 * @param name Full name, such as "Hugo Martin", possibly missing or blank.
 * @returns "Hugo", or `undefined` without a name.
 */
export function getFirstName(name: string | null | undefined): string | undefined {
  const [first = ''] = trimName(name).split(NAME_SEPARATOR);
  return first === '' ? undefined : first;
}

/**
 * Names a member at the start of a line, such as the history of a post.
 *
 * @param name Full name, missing once they deleted their account.
 * @returns "Hugo Martin", or « Un ancien membre » without a name.
 */
export function nameMember(name: string | null | undefined): string {
  return trimName(name) || FORMER_MEMBER;
}

/**
 * Names a member inside a sentence, such as « Soumise par… ».
 *
 * @param name Full name, missing once they deleted their account.
 * @returns "Hugo Martin", or « un ancien membre » without a name.
 */
export function nameMemberInSentence(name: string | null | undefined): string {
  return trimName(name) || FORMER_MEMBER_IN_SENTENCE;
}

/**
 * Trims a name that the API may leave out.
 *
 * @param name Full name, possibly missing or blank.
 * @returns The name, or an empty text without one.
 */
function trimName(name: string | null | undefined): string {
  return typeof name === 'string' ? name.trim() : '';
}
