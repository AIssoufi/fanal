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
  const [first = ''] = typeof name === 'string' ? name.trim().split(NAME_SEPARATOR) : [];
  return first === '' ? undefined : first;
}
