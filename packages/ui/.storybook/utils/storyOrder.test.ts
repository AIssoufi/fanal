import { describe, expect, it } from 'vitest';

import { DOCS_ENTRY_NAME, STORY_ORDER } from '../constants';
import { isTitleInStoryOrder, type StoryOrder } from './storyOrder';

/** Sources of every story file of the kit. */
const STORY_SOURCES = import.meta.glob<string>('../../src/**/*.stories.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Sources of every documentation page of the kit. */
const PAGE_SOURCES = import.meta.glob<string>('../../src/**/*.mdx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Title of the stories of a file, read in its source. */
const TITLE_PATTERN = /title: '([^']+)'/;

/** Title of a documentation page of its own, read in its source. */
const PAGE_TITLE_PATTERN = /<Meta title="([^"]+)" \/>/;

/**
 * A documentation page attached to a story file, which takes the title of its stories, and its
 * name, which Storybook reads in the source and the tab title leaves out.
 */
const ATTACHED_PAGE_PATTERN = /<Meta of=\{\w+\} name="([^"]+)" \/>/;

/** A small order, to test the walk apart from the one of the design. */
const ORDER: StoryOrder = ['Accueil', 'Composants', ['Actions', ['Button'], 'Navigation']];

describe('isTitleInStoryOrder', () => {
  it.each(['Accueil', 'Composants', 'Composants/Actions', 'Composants/Actions/Button'])(
    'finds %s',
    (title) => {
      expect(isTitleInStoryOrder({ title, order: ORDER })).toBe(true);
    },
  );

  it.each([
    ['a missing name', 'Composants/Actions/Dialog'],
    ['a missing group', 'Components/Button'],
    ['a name under another parent', 'Composants/Button'],
    ['a group without children', 'Composants/Navigation/NavItem'],
    ['a leaf with children asked', 'Accueil/Bienvenue'],
    ['an empty group', 'Composants//Button'],
    ['an empty title', ''],
    ['spaces alone', '   '],
  ])('misses %s', (_case, title) => {
    expect(isTitleInStoryOrder({ title, order: ORDER })).toBe(false);
  });

  it('misses a missing title or an empty order', () => {
    expect(isTitleInStoryOrder({ title: null, order: ORDER })).toBe(false);
    expect(isTitleInStoryOrder({ title: undefined, order: ORDER })).toBe(false);
    expect(isTitleInStoryOrder({ title: 'Accueil', order: [] })).toBe(false);
  });

  it('tolerates spaces around the groups', () => {
    expect(isTitleInStoryOrder({ title: 'Composants / Actions / Button', order: ORDER })).toBe(
      true,
    );
  });
});

describe('STORY_ORDER', () => {
  it('reads the titles of the story files', () => {
    expect(Object.keys(STORY_SOURCES).length).toBeGreaterThan(0);
  });

  it.each(Object.entries(STORY_SOURCES))('places the stories of %s', (_file, source) => {
    const title = TITLE_PATTERN.exec(source)?.[1];

    expect(title).toBeDefined();
    expect(isTitleInStoryOrder({ title, order: STORY_ORDER })).toBe(true);
  });
});

describe('STORY_ORDER of the documentation pages', () => {
  it('reads the documentation pages', () => {
    expect(Object.keys(PAGE_SOURCES).length).toBeGreaterThan(0);
  });

  it.each(Object.entries(PAGE_SOURCES))('places the page %s', (_file, source) => {
    const title = PAGE_TITLE_PATTERN.exec(source)?.[1];

    if (title === undefined) {
      expect(ATTACHED_PAGE_PATTERN.exec(source)?.[1]).toBe(DOCS_ENTRY_NAME);
      return;
    }
    expect(isTitleInStoryOrder({ title, order: STORY_ORDER })).toBe(true);
  });
});
