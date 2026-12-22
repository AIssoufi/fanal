import { afterEach, describe, expect, it } from 'vitest';

import { readAim } from './utils';

/**
 * Puts elements in the page, the first one on top at every point.
 *
 * @param html The elements.
 * @returns The elements at the root, in their order.
 */
function stack(html: string): Element[] {
  document.body.innerHTML = html;
  const elements = [...document.body.children];
  document.elementsFromPoint = () => elements;
  return elements;
}

/** A point of the window. */
const point = { x: 10, y: 10 };

describe('readAim', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('finds the day under the layer of the post held', () => {
    const [layer = null] = stack('<div></div><div data-drop-day="2026-12-18"></div>');

    expect(readAim({ point, layer })).toEqual({ date: '2026-12-18' });
  });

  it.each(['previous', 'next'])('finds the "%s" arrow', (arrow) => {
    stack(`<button data-drop-arrow="${arrow}"></button>`);

    expect(readAim({ point, layer: null })).toEqual({ arrow });
  });

  it('finds no day under what covers the calendar, such as a toast', () => {
    stack('<div role="status"></div><div data-drop-day="2026-12-18"></div>');

    expect(readAim({ point, layer: null })).toEqual({});
  });

  it('finds nothing out of the targets, nor with an unknown arrow', () => {
    stack('');
    expect(readAim({ point, layer: null })).toEqual({});

    stack('<button data-drop-arrow="up"></button>');
    expect(readAim({ point, layer: null })).toEqual({});
  });
});
