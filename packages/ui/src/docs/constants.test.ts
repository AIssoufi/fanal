import { describe, expect, it } from 'vitest';

import { STORY_ORDER } from '../../.storybook/constants';
import { isTitleInStoryOrder } from '../../.storybook/utils/storyOrder';
import { DESIGN_SYSTEM_README_HEADINGS, DOC_PAGE_TITLES } from './constants';
import { DESIGN_SYSTEM_README } from './designSystemReadme';
import { extractMarkdownSection } from './utils/markdown';

describe('DOC_PAGE_TITLES', () => {
  it.each(Object.values(DOC_PAGE_TITLES))('names the page %s of the sidebar', (title) => {
    expect(isTitleInStoryOrder({ title, order: STORY_ORDER })).toBe(true);
  });
});

describe('DESIGN_SYSTEM_README_HEADINGS', () => {
  it.each(Object.values(DESIGN_SYSTEM_README_HEADINGS))(
    'names a section of the README of the design system: %s',
    (heading) => {
      expect(extractMarkdownSection({ markdown: DESIGN_SYSTEM_README, heading })).not.toBe('');
    },
  );
});
