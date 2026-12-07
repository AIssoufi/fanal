/** A Markdown heading: its hashes and its text. */
const HEADING_PATTERN = /^(#{1,6})\s+(.+?)\s*#*\s*$/;

/** Start or end of a fenced code block. */
const FENCE_PATTERN = /^\s*(```|~~~)/;

/** Parameters of {@link extractMarkdownSection}. */
export interface ExtractMarkdownSectionParams {
  /** Markdown document, such as `docs/design-system/README.md`. */
  markdown: string;
  /** Text of the heading of the section, such as « Règles de conception ». */
  heading: string;
}

/**
 * Takes one section out of a Markdown document, so a page imports it as it is instead of a copy
 * to maintain: the lines under its heading, up to the next heading of the same level or above.
 * Headings inside fenced code blocks are not headings.
 *
 * @param params The document and the heading.
 * @returns The body of the section without its heading, trimmed; an empty text when the
 * document has no such heading.
 * @example
 * extractMarkdownSection({ markdown: '## A\nText\n## B', heading: 'A' }); // 'Text'
 */
export function extractMarkdownSection({
  markdown,
  heading,
}: ExtractMarkdownSectionParams): string {
  const lines = markdown.split(/\r?\n/);
  const body: string[] = [];
  let sectionLevel: number | undefined;
  let isInFence = false;

  for (const line of lines) {
    if (FENCE_PATTERN.test(line)) {
      isInFence = !isInFence;
    }
    const match = isInFence ? null : HEADING_PATTERN.exec(line);
    const level = match?.[1]?.length;
    const isHeading = level !== undefined;

    if (sectionLevel === undefined) {
      const isSectionHeading = isHeading && match?.[2] === heading.trim();
      if (isSectionHeading) {
        sectionLevel = level;
      }
      continue;
    }

    const endsSection = isHeading && level <= sectionLevel;
    if (endsSection) {
      break;
    }
    body.push(line);
  }
  return body.join('\n').trim();
}
