/** Largest width of the text of a documentation page, in pixels (SbWelcome, SbColors mockups). */
export const DOC_PAGE_MAX_WIDTH_PX = 1040;

/** Largest width of the text of the page of a component, in pixels (SbButtonDocs mockup). */
export const NARROW_DOC_PAGE_MAX_WIDTH_PX = 1000;

/** Letter spacing of the small capitals above a page title (« Fondations »). */
export const EYEBROW_LETTER_SPACING = '0.08em';

/**
 * Class that frees an element from the styles that Storybook gives the documentation pages, as
 * its `Unstyled` block does, so the pages keep the styles of the kit.
 */
export const STORYBOOK_UNSTYLED_CLASS = 'sb-unstyled';

/** Classes of the frame that Storybook puts around a documentation page. */
export const STORYBOOK_DOCS_FRAME = {
  wrapper: '.sbdocs-wrapper',
  content: '.sbdocs-content',
} as const;
