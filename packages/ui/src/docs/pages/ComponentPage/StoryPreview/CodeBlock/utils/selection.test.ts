import { afterEach, describe, expect, it, vi } from 'vitest';

import { selectContents } from './selection';

/** Code of a story, over several lines with their indent. */
const CODE = "import { Button } from '@fanal/ui';\n\n  <Button />\n";

/**
 * Puts an element holding a text in the page.
 *
 * @param text Its text.
 * @returns The element.
 */
function renderText(text: string) {
  const element = document.createElement('pre');
  element.textContent = text;
  document.body.append(element);
  return element;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.getSelection()?.removeAllRanges();
  document.body.replaceChildren();
});

describe('selectContents', () => {
  it('selects the whole text of the element, lines and indent kept', () => {
    const element = renderText(CODE);

    expect(selectContents(element)).toBe(true);

    expect(document.getSelection()?.toString()).toBe(CODE);
  });

  it('replaces what the page had selected', () => {
    const other = renderText('Programmer');
    document.getSelection()?.selectAllChildren(other);
    const element = renderText(CODE);

    selectContents(element);

    expect(document.getSelection()?.toString()).toBe(CODE);
    expect(document.getSelection()?.rangeCount).toBe(1);
  });

  it('selects an element without text', () => {
    const element = renderText('');

    expect(selectContents(element)).toBe(true);

    expect(document.getSelection()?.anchorNode).toBe(element);
    expect(document.getSelection()?.toString()).toBe('');
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
  ])('selects nothing without element (%s)', (_case, element) => {
    const other = renderText('Programmer');
    document.getSelection()?.selectAllChildren(other);

    expect(selectContents(element)).toBe(false);

    expect(document.getSelection()?.toString()).toBe('Programmer');
  });

  it('selects nothing on a page that gives no selection', () => {
    const element = renderText(CODE);
    vi.spyOn(document, 'getSelection').mockReturnValue(null);

    expect(selectContents(element)).toBe(false);
  });
});
