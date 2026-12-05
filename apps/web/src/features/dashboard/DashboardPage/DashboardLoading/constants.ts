/** Ids of the four skeletons of the key figures, in their order on the page. */
export const FIGURE_SKELETON_IDS = ['scheduled', 'drafts', 'published', 'accounts'] as const;

/** Width of the bar of what a figure counts, as in the mockup. */
export const FIGURE_LABEL_WIDTH = '60%';

/** Width of the bar of a figure. */
export const FIGURE_VALUE_WIDTH = '40%';

/** Width of the bar of the line under a figure. */
export const FIGURE_HINT_WIDTH = '70%';

/** Width of the bar of the title of the posts. */
export const POSTS_TITLE_WIDTH = '140px';

/** Widths of the bars of the five posts, their title then their time and networks. */
export const POST_SKELETON_WIDTHS = [
  { title: '70%', meta: '40%' },
  { title: '55%', meta: '35%' },
  { title: '65%', meta: '45%' },
  { title: '50%', meta: '30%' },
  { title: '60%', meta: '38%' },
] as const;

/** Width of the pill of the state of a post. */
export const PILL_WIDTH = '84px';

/** Width of the bar of the title of the column on the right. */
export const ASIDE_TITLE_WIDTH = '110px';

/** Ids of the two blocks of the column on the right. */
export const ASIDE_BLOCK_IDS = ['first', 'second'] as const;

/** Height of a block of the column on the right. */
export const ASIDE_BLOCK_HEIGHT = '96px';

/** Length of a beat of the skeletons, as in the mockup. */
export const PULSE_DURATION = '1.6s';

/** Opacity of the skeletons at the middle of a beat. */
export const PULSE_LOW_OPACITY = 0.55;
