import { describe, expect, it } from 'vitest';

import designSystemReadme from '../../../../../docs/design-system/README.md?raw';
import { extractMarkdownSection } from './markdown';

/** A document of the tests. */
const DOCUMENT = [
  '# Fanal',
  '',
  '## Accessibilité',
  '',
  '- Contraste 4.5:1.',
  '',
  '## Règles de conception',
  '',
  'Intro.',
  '',
  '### Valeurs',
  '',
  'Des jetons.',
  '',
  '```md',
  '## Not a heading',
  '```',
  '',
  '## Annexe',
  '',
  'Fin.',
].join('\n');

describe('extractMarkdownSection', () => {
  it('takes the body of a section, its subsections and code blocks included', () => {
    expect(extractMarkdownSection({ markdown: DOCUMENT, heading: 'Règles de conception' })).toBe(
      ['Intro.', '', '### Valeurs', '', 'Des jetons.', '', '```md', '## Not a heading', '```'].join(
        '\n',
      ),
    );
  });

  it('stops at the next heading of the same level', () => {
    expect(extractMarkdownSection({ markdown: DOCUMENT, heading: 'Accessibilité' })).toBe(
      '- Contraste 4.5:1.',
    );
  });

  it('takes a subsection up to the next heading of its level or above', () => {
    expect(extractMarkdownSection({ markdown: DOCUMENT, heading: 'Valeurs' })).toBe(
      ['Des jetons.', '', '```md', '## Not a heading', '```'].join('\n'),
    );
  });

  it('runs to the end of the document for the last section', () => {
    expect(extractMarkdownSection({ markdown: DOCUMENT, heading: 'Annexe' })).toBe('Fin.');
  });

  it('reads Windows line ends and closing hashes', () => {
    expect(extractMarkdownSection({ markdown: '## A ##\r\nText\r\n## B', heading: 'A' })).toBe(
      'Text',
    );
  });

  it.each([
    ['a missing heading', DOCUMENT, 'Composants'],
    ['a heading inside a code block', DOCUMENT, 'Not a heading'],
    ['an empty document', '', 'Accessibilité'],
    ['an empty heading', DOCUMENT, ''],
  ])('gives an empty text for %s', (_case, markdown, heading) => {
    expect(extractMarkdownSection({ markdown, heading })).toBe('');
  });

  it('finds the sections that the pages import in the README of the design system', () => {
    for (const heading of ['Règles de conception', 'Accessibilité', 'Iconographie']) {
      expect(extractMarkdownSection({ markdown: designSystemReadme, heading })).not.toBe('');
    }
  });
});
