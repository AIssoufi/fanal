import { afterEach, describe, expect, it, vi } from 'vitest';

import { isSameAim, placeCompactCard, placeRefusal, readAim } from './utils';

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

/** Date of the post held. */
const origin = { date: '2026-12-03', time: '14:40' };

describe('readAim', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('finds the day under the layer of the post held', () => {
    const [layer = null] = stack('<div></div><div data-drop-day="2026-12-18"></div>');

    expect(readAim({ point, layer, cardTop: 0, origin })).toEqual({ date: '2026-12-18' });
  });

  it.each(['previous', 'next'])('finds the "%s" arrow', (arrow) => {
    stack(`<button data-drop-arrow="${arrow}"></button>`);

    expect(readAim({ point, layer: null, cardTop: 0, origin })).toEqual({ arrow });
  });

  it('finds no day under what covers the calendar, such as a toast', () => {
    stack('<div role="status"></div><div data-drop-day="2026-12-18"></div>');

    expect(readAim({ point, layer: null, cardTop: 0, origin })).toEqual({});
  });

  it('finds nothing out of the targets, nor with an unknown arrow', () => {
    stack('');
    expect(readAim({ point, layer: null, cardTop: 0, origin })).toEqual({});

    stack('<button data-drop-arrow="up"></button>');
    expect(readAim({ point, layer: null, cardTop: 0, origin })).toEqual({});
  });

  it('reads the time of the card in the hours of a day of the week', () => {
    stack('<div data-drop-day="2026-12-04" data-drop-row="hours"></div>');
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 100, 100, 672),
    );

    expect(readAim({ point, layer: null, cardTop: 480, origin })).toEqual({
      date: '2026-12-04',
      row: 'hours',
      time: '14:45',
    });
  });

  it('reads the own time of the post at its place, a step away from it', () => {
    stack('<div data-drop-day="2026-12-03" data-drop-row="hours"></div>');
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 100, 100, 672),
    );

    expect(readAim({ point, layer: null, cardTop: 480, origin })).toMatchObject({ time: '14:40' });
    expect(readAim({ point, layer: null, cardTop: 483, origin })).toMatchObject({ time: '14:45' });
  });

  it.each(['before', 'after'])('finds the row "%s" of a day, without a time', (row) => {
    stack(`<div data-drop-day="2026-12-04" data-drop-row="${row}"></div>`);

    expect(readAim({ point, layer: null, cardTop: 480, origin })).toEqual({
      date: '2026-12-04',
      row,
    });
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

describe('placeRefusal', () => {
  /** The label of the week, in the window of the boards. */
  const sizes = { label: { width: 109, height: 24 }, viewport: { width: 1440, height: 900 } };

  /** Offset of the label below a card of 52 px, and above it. */
  const BELOW = 56;
  const ABOVE = -28;

  it.each([
    ['4 px below the card, at its left edge', { left: 600, top: 300 }, { x: 0, y: BELOW }],
    ['below it, exactly 8 px from the bottom', { left: 600, top: 812 }, { x: 0, y: BELOW }],
    ['above it, one pixel lower', { left: 600, top: 813 }, { x: 0, y: ABOVE }],
    ['above a card partly under the window', { left: 600, top: 880 }, { x: 0, y: ABOVE }],
    ['at its left edge, exactly 8 px from the right', { left: 1323, top: 300 }, { x: 0, y: BELOW }],
    ['one pixel to the left, one pixel further', { left: 1324, top: 300 }, { x: -1, y: BELOW }],
    ['above and to the left in the corner', { left: 1400, top: 860 }, { x: -77, y: ABOVE }],
    ['with a card out of the left edge', { left: -20, top: 300 }, { x: 0, y: BELOW }],
  ])('places the label %s', (_name, { left, top }, place) => {
    expect(placeRefusal({ card: { left, top, bottom: top + 52 }, ...sizes })).toEqual(place);
  });
});
