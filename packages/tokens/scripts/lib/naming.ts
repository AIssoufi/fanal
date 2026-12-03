/**
 * Converts a kebab-case token name to the camelCase key used in the theme contract.
 *
 * @param name Token name, such as `surface-muted` or `display-xl`.
 * @returns The camelCase key, such as `surfaceMuted`; digits stay as they are (`2xl`).
 * @example toCamelCase('on-accent-tint') // 'onAccentTint'
 */
export function toCamelCase(name: string): string {
  return name.replace(/-([a-z0-9])/g, (_match, letter: string) => letter.toUpperCase());
}

/** Parameters of {@link toContractKey}. */
export interface ToContractKeyParams {
  /** Token name from `tokens.json`, such as `radius-2xl`. */
  name: string;
  /** Category prefix to drop, such as `radius-`; empty to keep the whole name. */
  prefix: string;
}

/**
 * Builds the contract key of a token: drops the category prefix, then converts to camelCase.
 *
 * @returns The key, such as `2xl` for `radius-2xl` or `controlLg` for `control-lg`.
 * @throws {Error} When the name does not start with the prefix, or nothing is left after it.
 * @example toContractKey({ name: 'space-10', prefix: 'space-' }) // '10'
 */
export function toContractKey({ name, prefix }: ToContractKeyParams): string {
  if (!name.startsWith(prefix)) {
    throw new Error(`Token "${name}" should start with "${prefix}".`);
  }

  const key = toCamelCase(name.slice(prefix.length));
  if (key === '') {
    throw new Error(`Token "${name}" has no name after its "${prefix}" prefix.`);
  }

  return key;
}
