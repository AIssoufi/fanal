/** Most letters of a set of initials: those of the first and second words. */
const MAX_INITIALS = 2;

/**
 * Takes the initials of a name, in capitals: the first letter of its first two words.
 *
 * @param name A person or workspace name, such as "Maison Lumen".
 * @returns "ML", or an empty string for a blank or non-text name.
 * @example getInitials('camille roux'); // "CR"
 */
export function getInitials(name: unknown): string {
  if (typeof name !== 'string') {
    return '';
  }
  return name
    .trim()
    .split(/\s+/)
    .filter((word) => word !== '')
    .slice(0, MAX_INITIALS)
    .map((word) => word.charAt(0).toLocaleUpperCase('fr-FR'))
    .join('');
}
