import type { ReactNode } from 'react';

import { ICON_GRID_SIZE_PX } from '../../../components/Icon/constants';

/** Stroke width of the arrows, links, code and copy drawings of the mockups, in grid units. */
const ARROW_STROKE_WIDTH = 2;

/** Stroke width of the drawings of the SbWelcome mockup, as the icons of the kit. */
const DRAWING_STROKE_WIDTH = 1.8;

/**
 * Drawings of the documentation pages that the kit has no icon for, from the SbWelcome and
 * SbButtonDocs mockups, on the 24 px grid of the kit.
 */
const DOC_ICON_SHAPES = {
  arrowRight: { strokeWidth: ARROW_STROKE_WIDTH, shape: <path d="M5 12h14M13 6l6 6-6 6" /> },
  externalLink: {
    strokeWidth: ARROW_STROKE_WIDTH,
    shape: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  },
  code: { strokeWidth: ARROW_STROKE_WIDTH, shape: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4" /> },
  copy: {
    strokeWidth: ARROW_STROKE_WIDTH,
    shape: (
      <>
        <rect x="9" y="9" width="11" height="11" rx="2" />
        <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
      </>
    ),
  },
  token: {
    strokeWidth: DRAWING_STROKE_WIDTH,
    shape: <rect x="3" y="3" width="18" height="18" rx="3" />,
  },
  accessibility: {
    strokeWidth: DRAWING_STROKE_WIDTH,
    shape: (
      <>
        <circle cx="12" cy="4.5" r="1.5" />
        <path d="M5 8l7 1.5L19 8M12 9.5V14l-3 6M12 14l3 6" />
      </>
    ),
  },
  document: {
    strokeWidth: DRAWING_STROKE_WIDTH,
    shape: (
      <>
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
        <path d="M14 3v5h5M9 13h6M9 17h6" />
      </>
    ),
  },
} as const satisfies Record<string, { strokeWidth: number; shape: ReactNode }>;

/** Name of a drawing of the documentation pages. */
export type DocIconName = keyof typeof DOC_ICON_SHAPES;

/** Props of {@link DocIcon}. */
export interface DocIconProps {
  /** Drawing to show; an unknown name renders nothing. */
  name?: DocIconName;
  /** Class that sets the size (24 px by default) and the color, which the stroke follows. */
  className?: string;
}

/**
 * Decorative drawing of the documentation pages, for the arrows, links and principles that the
 * icons of the kit do not cover. Always next to a text that carries the meaning.
 */
export function DocIcon({ name, className }: DocIconProps) {
  const icon = name === undefined ? undefined : DOC_ICON_SHAPES[name];
  if (icon === undefined) {
    return null;
  }
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={ICON_GRID_SIZE_PX}
      height={ICON_GRID_SIZE_PX}
      viewBox={`0 0 ${String(ICON_GRID_SIZE_PX)} ${String(ICON_GRID_SIZE_PX)}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={icon.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icon.shape}
    </svg>
  );
}
