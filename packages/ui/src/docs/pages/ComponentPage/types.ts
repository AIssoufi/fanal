import type { ReactNode } from 'react';

import type { VARIANT_COLUMN_COUNTS } from './constants';

/** Advice of the « Usage » section of the page of a component. */
export interface ComponentUsage {
  /** What to do, one sentence each, in the « À faire » box. */
  do?: readonly string[];
  /** What to avoid, one sentence each, in the « À éviter » box. */
  dont?: readonly string[];
}

/** Number of columns of the « Variantes » grid, one of {@link VARIANT_COLUMN_COUNTS}. */
export type VariantColumnCount = (typeof VARIANT_COLUMN_COUNTS)[number];

/**
 * Fields of `parameters.docs` in the stories of a component that its documentation page reads
 * (`docs/maquettes/storybook.md`), next to those of Storybook. The texts are in French: they are
 * shown as they are.
 */
export interface ComponentDocsParameters {
  /** Description of the component under its name, in French (the comment of the code is not). */
  description?: {
    /** One or two sentences: what the component is for. */
    component?: string;
  };
  /** Advice of the « Usage » section. */
  usage?: ComponentUsage;
  /** Lines of the « Accessibilité » section; `code` between backticks. */
  a11y?: readonly string[];
  /** Names of the tokens of `tokens.json` that the component uses, such as `accent`. */
  tokens?: readonly string[];
  /** File of `docs/maquettes` that draws the component in the app, such as `Main.dc.html`. */
  mockup?: string;
  /**
   * Columns of the « Variantes » grid: 4 as in SbButtonDocs, fewer for wide components.
   *
   * @default 4
   */
  variantColumns?: VariantColumnCount;
  /** How Storybook renders the stories on the page: in the page, or in a frame of a height. */
  story?: {
    /** Whether a story renders in the page itself; a dialog needs its own frame. */
    inline?: boolean;
    /** Height of the frame of a story that does not render in the page, such as `480px`. */
    height?: string;
  };
}

/** A row of the « Propriétés » table. */
export interface PropRow {
  /** Name of the property, such as `variant`. */
  name: string;
  /** Its type, such as `boolean`. */
  type: string;
  /** Its default value, such as `false`, or an empty text without one. */
  defaultValue: string;
  /** What it does, in French; an empty text without description. */
  description: string;
}

/** A link of the head of the page, such as « Code source ». */
export interface ComponentLink {
  /** Text of the link. */
  label: string;
  /** Address it opens, in a new tab. */
  href: string;
}

/** A story of the « Variantes » grid. */
export interface VariantItem {
  /** Id of the story, unique on the page. */
  id: string;
  /** Name of the story, such as « Principal ». */
  name: string;
  /** The story, rendered. */
  story: ReactNode;
}
