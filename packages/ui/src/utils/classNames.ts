/** A class name, or a falsy value for a class that does not apply. */
export type ClassNameValue = string | false | null | undefined;

/**
 * Joins class names into one `className` value, skipping the empty and falsy ones.
 *
 * @param classNames The class names, such as a recipe's class and the one a caller passed.
 * @returns The class names separated by a space, or an empty string when none applies.
 * @example
 * joinClassNames([buttonRecipe({ variant }), className]); // 'Button_base Button_primary custom'
 */
export function joinClassNames(classNames: readonly ClassNameValue[]): string {
  return classNames
    .filter((className) => typeof className === 'string' && className !== '')
    .join(' ');
}
