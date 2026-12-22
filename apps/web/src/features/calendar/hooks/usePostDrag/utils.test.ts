import { afterEach, describe, expect, it, vi } from 'vitest';

import { isSameAim, placeCompactCard, readAim } from './utils';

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
    vi.restoreAllMocks();
    document.body.innerHTML = '';
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('finds the day under the layer of the post held', () => {
    const [layer = null] = stack('<div></div><div data-drop-day="2026-12-18"></div>');

    expect(readAim({ point, layer, cardTop: 0 })).toEqual({ date: '2026-12-18' });
  });

  it.each(['previous', 'next'])('finds the "%s" arrow', (arrow) => {
    stack(`<button data-drop-arrow="${arrow}"></button>`);

    expect(readAim({ point, layer: null, cardTop: 0 })).toEqual({ arrow });
  });

  it('finds no day under what covers the calendar, such as a toast', () => {
    stack('<div role="status"></div><div data-drop-day="2026-12-18"></div>');

    expect(readAim({ point, layer: null, cardTop: 0 })).toEqual({});
  });

  it('finds nothing out of the targets, nor with an unknown arrow', () => {
    stack('');
    expect(readAim({ point, layer: null, cardTop: 0 })).toEqual({});

    stack('<button data-drop-arrow="up"></button>');
    expect(readAim({ point, layer: null, cardTop: 0 })).toEqual({});
  });

  it('reads the time of the card in the hours of a day of the week', () => {
    stack('<div data-drop-day="2026-12-04" data-drop-row="hours"></div>');
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 100, 100, 672),
    );

    expect(readAim({ point, layer: null, cardTop: 480 })).toEqual({
      date: '2026-12-04',
      row: 'hours',
      time: '14:45',
    });
  });

  it.each(['before', 'after'])('finds the row "%s" of a day, without a time', (row) => {
    stack(`<div data-drop-day="2026-12-04" data-drop-row="${row}"></div>`);

    expect(readAim({ point, layer: null, cardTop: 480 })).toEqual({ date: '2026-12-04', row });
  });
});

describe('isSameAim', () => {
  const last = { date: '2026-12-04', row: 'hours', time: '14:45' } as const;

  it('tells an aim that did not change', () => {
    expect(isSameAim({ last, next: { ...last } })).toBe(true);
    expect(isSameAim({ last: {}, next: {} })).toBe(true);
  });

  it.each([
    { ...last, date: '2026-12-05' },
    { ...last, time: '15:00' },
    { date: last.date, row: 'after' } as const,
    { arrow: 'next' } as const,
    {},
  ])('tells a change to %o', (next) => {
    expect(isSameAim({ last, next })).toBe(false);
  });
});

describe('placeCompactCard', () => {
  /** A card of the height of the boards, on their phone. */
  const card = { cardHeight: 68, windowWidth: 390 };

  it.each([
    ['above the finger, centered', { x: 195, y: 400 }, { x: 63, y: 268 }],
    ['inside the left edge', { x: 20, y: 400 }, { x: 8, y: 268 }],
    ['inside the right edge', { x: 380, y: 400 }, { x: 118, y: 268 }],
    ['at the top, 64 px above the finger', { x: 195, y: 140 }, { x: 63, y: 8 }],
    ['closer to the finger under the top', { x: 195, y: 100 }, { x: 63, y: 8 }],
    ['down to the finger', { x: 195, y: 76 }, { x: 63, y: 8 }],
    ['below the finger once it would cover it', { x: 195, y: 75 }, { x: 63, y: 139 }],
  ])('places the card %s', (_name, point, place) => {
    expect(placeCompactCard({ point, ...card })).toEqual(place);
  });

  it('keeps the left edge of the card on a screen narrower than it', () => {
    expect(
      placeCompactCard({ point: { x: 100, y: 400 }, cardHeight: 68, windowWidth: 240 }).x,
    ).toBe(8);
  });
});
