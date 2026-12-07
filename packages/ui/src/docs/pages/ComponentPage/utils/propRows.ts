import type { PropRow } from '../types';

/** The parts of an argType of Storybook that the « Propriétés » table reads. */
export interface ArgTypeLike {
  /** What the property does. */
  description?: unknown;
  /** Type of Storybook, such as `{ name: 'boolean' }`. */
  type?: unknown;
  /** What the tables of Storybook show of it. */
  table?: {
    /** Whether the property is left out of the tables. */
    disable?: unknown;
    /** Type shown, such as `{ summary: 'boolean' }`. */
    type?: { summary?: unknown } | null;
    /** Default value shown, such as `{ summary: 'false' }`. */
    defaultValue?: { summary?: unknown } | null;
  } | null;
}

/** A string literal in double quotes, escapes included, as Storybook writes it: `"primary"`. */
const DOUBLE_QUOTED_LITERAL_PATTERN = /"((?:[^"\\]|\\.)*)"/g;

/** A quote or a backslash, which a literal in single quotes would have to escape. */
const SINGLE_QUOTE_ESCAPE_PATTERN = /['\\]/;

/** ArgTypes by name of property, as Storybook gives them; any other value counts as none. */
export type ArgTypesLike = Readonly<Record<string, ArgTypeLike | null | undefined>>;

/** Parameters of {@link buildPropRows}. */
export interface BuildPropRowsParams {
  /**
   * ArgTypes that Storybook extracts from the types of the component: the names, types and
   * default values, with the English description of the code, which the table leaves out.
   */
  docgenArgTypes?: unknown;
  /**
   * ArgTypes of the stories: the French description of each property, and the properties that
   * the types do not list, such as the `children` of a native element.
   */
  storyArgTypes?: unknown;
}

/**
 * Reads a value as argTypes: an object of argTypes by name, or none.
 *
 * @param value The value of Storybook.
 * @returns The argTypes; an empty object for anything else.
 */
function toArgTypes(value: unknown): ArgTypesLike {
  const isRecord = typeof value === 'object' && value !== null && !Array.isArray(value);
  return isRecord ? (value as ArgTypesLike) : {};
}

/**
 * Reads a text that is not blank.
 *
 * @param value A value of an argType.
 * @returns The text, trimmed, or an empty text.
 */
function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Reads the name of a type of Storybook, such as the `boolean` of `{ name: 'boolean' }`.
 *
 * @param type The type of an argType.
 * @returns The name, or an empty text.
 */
function readTypeName(type: unknown): string {
  if (typeof type === 'string') {
    return type.trim();
  }
  const hasName = typeof type === 'object' && type !== null && 'name' in type;
  return hasName ? readText(type.name) : '';
}

/**
 * Writes the string literals of a type in single quotes, as the code of the kit does.
 *
 * @param type A type, such as `"primary" | "secondary"`.
 * @returns The type, such as `'primary' | 'secondary'`; a literal that holds a quote or a
 * backslash stays as it is.
 * @example
 * toSingleQuotes('"button" | "submit"'); // "'button' | 'submit'"
 */
export function toSingleQuotes(type: string): string {
  return type.replace(DOUBLE_QUOTED_LITERAL_PATTERN, (literal, content: string) => {
    const needsEscape = SINGLE_QUOTE_ESCAPE_PATTERN.test(content);
    return needsEscape ? literal : `'${content}'`;
  });
}

/**
 * Picks the first text that is not empty.
 *
 * @param texts Texts in their order of preference.
 * @returns The first one, or an empty text.
 */
function firstText(texts: readonly string[]): string {
  return texts.find((text) => text !== '') ?? '';
}

/**
 * Builds the rows of the « Propriétés » table of a component: the properties of its types, in
 * their order, after those that only its stories describe (such as `children`). The type and the
 * default come from the stories first, then from the types; the description only from the
 * stories, since the one of the code is in English. A property disabled in the tables is left out,
 * and the string literals of the types are written in single quotes.
 *
 * @param params The argTypes of the types and those of the stories.
 * @returns The rows; an empty list without argTypes.
 * @example
 * buildPropRows({
 *   docgenArgTypes: { isLoading: { table: { type: { summary: 'boolean' } } } },
 *   storyArgTypes: { isLoading: { description: 'Action en cours' } },
 * });
 * // [{ name: 'isLoading', type: 'boolean', defaultValue: '', description: 'Action en cours' }]
 */
export function buildPropRows({ docgenArgTypes, storyArgTypes }: BuildPropRowsParams): PropRow[] {
  const docgen = toArgTypes(docgenArgTypes);
  const stories = toArgTypes(storyArgTypes);
  const storyOnlyNames = Object.keys(stories).filter((name) => {
    const isDescribed = readText(stories[name]?.description) !== '';
    return isDescribed && !Object.hasOwn(docgen, name);
  });
  const names = [...storyOnlyNames, ...Object.keys(docgen)];

  return names
    .filter((name) => {
      const isDisabled =
        stories[name]?.table?.disable === true || docgen[name]?.table?.disable === true;
      return !isDisabled;
    })
    .map((name) => {
      const story = stories[name];
      const type = docgen[name];
      return {
        name,
        type: toSingleQuotes(
          firstText([
            readText(story?.table?.type?.summary),
            readText(type?.table?.type?.summary),
            readTypeName(type?.type),
            readTypeName(story?.type),
          ]),
        ),
        defaultValue: firstText([
          readText(story?.table?.defaultValue?.summary),
          readText(type?.table?.defaultValue?.summary),
        ]),
        description: readText(story?.description),
      };
    });
}
