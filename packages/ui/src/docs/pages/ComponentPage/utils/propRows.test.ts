import { describe, expect, it } from 'vitest';

import { buildPropRows, toSingleQuotes } from './propRows';

/** ArgTypes that Storybook extracts from the types of Button, trimmed to what the table reads. */
const BUTTON_DOCGEN = {
  variant: {
    description: 'Role of the button.',
    type: { name: 'enum' },
    table: {
      type: { summary: '"danger" | "primary" | "secondary"' },
      defaultValue: { summary: "'secondary'" },
    },
  },
  icon: {
    description: 'Icon drawn before the label.',
    type: { name: 'enum' },
    table: { type: { summary: '"alert" | "calendar" | "check"' } },
  },
  isLoading: {
    description: 'Whether the action of the button is running.',
    type: { name: 'boolean' },
    table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
  },
};

/** ArgTypes of the stories of Button: the French descriptions and the label. */
const BUTTON_STORIES = {
  variant: { description: 'Rôle de l’action', control: 'inline-radio' },
  icon: { description: 'Icône avant le libellé', table: { type: { summary: 'IconName' } } },
  isLoading: { description: 'Action en cours' },
  children: { description: 'Libellé du bouton', table: { type: { summary: 'ReactNode' } } },
};

describe('buildPropRows', () => {
  it('lists the properties of the types after those that only the stories describe', () => {
    expect(buildPropRows({ docgenArgTypes: BUTTON_DOCGEN, storyArgTypes: BUTTON_STORIES })).toEqual(
      [
        { name: 'children', type: 'ReactNode', defaultValue: '', description: 'Libellé du bouton' },
        {
          name: 'variant',
          type: "'danger' | 'primary' | 'secondary'",
          defaultValue: "'secondary'",
          description: 'Rôle de l’action',
        },
        { name: 'icon', type: 'IconName', defaultValue: '', description: 'Icône avant le libellé' },
        {
          name: 'isLoading',
          type: 'boolean',
          defaultValue: 'false',
          description: 'Action en cours',
        },
      ],
    );
  });

  it('never shows the English description of the code', () => {
    const rows = buildPropRows({ docgenArgTypes: BUTTON_DOCGEN, storyArgTypes: {} });

    expect(rows.map(({ description }) => description)).toEqual(['', '', '']);
  });

  it('leaves out the story argTypes without description, such as those inferred from args', () => {
    const rows = buildPropRows({
      storyArgTypes: { label: { type: { name: 'string' } }, title: { description: '  ' } },
    });

    expect(rows).toEqual([]);
  });

  it('leaves out a property disabled in the tables, by the stories or by the types', () => {
    const rows = buildPropRows({
      docgenArgTypes: { ...BUTTON_DOCGEN, ref: { table: { disable: true } } },
      storyArgTypes: { ...BUTTON_STORIES, icon: { table: { disable: true } } },
    });

    expect(rows.map(({ name }) => name)).toEqual(['children', 'variant', 'isLoading']);
  });

  it('falls back on the name of the type, then on an empty text', () => {
    const rows = buildPropRows({
      docgenArgTypes: { open: { type: { name: 'boolean' } }, size: { type: 'string' }, gap: {} },
      storyArgTypes: { extra: { description: 'Sans type', type: { name: 'number' } } },
    });

    expect(rows.map(({ name, type }) => [name, type])).toEqual([
      ['extra', 'number'],
      ['open', 'boolean'],
      ['size', 'string'],
      ['gap', ''],
    ]);
  });

  it('reads malformed argTypes as none', () => {
    expect(buildPropRows({})).toEqual([]);
    expect(buildPropRows({ docgenArgTypes: null, storyArgTypes: 'variant' })).toEqual([]);
    expect(buildPropRows({ docgenArgTypes: ['variant'] })).toEqual([]);
    expect(
      buildPropRows({
        docgenArgTypes: { variant: null, icon: { table: null, description: 42 } },
        storyArgTypes: { variant: { description: 12, table: { type: null } } },
      }),
    ).toEqual([
      { name: 'variant', type: '', defaultValue: '', description: '' },
      { name: 'icon', type: '', defaultValue: '', description: '' },
    ]);
  });
});

describe('toSingleQuotes', () => {
  it('writes the string literals of a union in single quotes', () => {
    expect(toSingleQuotes('"button" | "submit" | "reset"')).toBe("'button' | 'submit' | 'reset'");
  });

  it('writes an empty literal in single quotes', () => {
    expect(toSingleQuotes('"" | "x"')).toBe("'' | 'x'");
  });

  it('keeps a type without literals, a literal holding a quote and a lone quote', () => {
    expect(toSingleQuotes('boolean')).toBe('boolean');
    expect(toSingleQuotes('"l’accent"')).toBe("'l’accent'");
    expect(toSingleQuotes(`"it's"`)).toBe(`"it's"`);
    expect(toSingleQuotes('"a\\"b"')).toBe('"a\\"b"');
    expect(toSingleQuotes('"open')).toBe('"open');
    expect(toSingleQuotes('')).toBe('');
  });
});
