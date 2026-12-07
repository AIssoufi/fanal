/** Parameters of {@link filterIconNames}. */
export interface FilterIconNamesParams<Name extends string> {
  /** Names of the icons, in their order. */
  names: readonly Name[];
  /** What the reader typed. */
  query?: string;
}

/**
 * Keeps the icons whose name holds the search, whatever its case and the spaces around it.
 *
 * @param params The names and the search.
 * @returns The matching names, in their order; every name for a blank search.
 * @example
 * filterIconNames({ names: ['chevronLeft', 'close'], query: 'CHEV' }); // ['chevronLeft']
 */
export function filterIconNames<Name extends string>({
  names,
  query = '',
}: FilterIconNamesParams<Name>): Name[] {
  const search = query.trim().toLowerCase();
  if (search === '') {
    return [...names];
  }
  return names.filter((name) => name.toLowerCase().includes(search));
}
