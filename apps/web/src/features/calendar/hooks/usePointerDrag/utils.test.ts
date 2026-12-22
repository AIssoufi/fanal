import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getEdgeScroll,
  getSideScroll,
  isDragStart,
  isFinger,
  swallowNextClick,
  vibrateOnLift,
} from './utils';

describe('isDragStart', () => {
  it.each([
    ['a mouse', { pointerType: 'mouse', button: 0, ctrlKey: false }, true],
    ['a pen', { pointerType: 'pen', button: 0, ctrlKey: false }, true],
    ['a finger', { pointerType: 'touch', button: 0, ctrlKey: false }, true],
    [
      'a second finger',
      { pointerType: 'touch', button: 0, ctrlKey: false, isPrimary: false },
      false,
    ],
    ['the secondary button', { pointerType: 'mouse', button: 2, ctrlKey: false }, false],
    ['a click with Control', { pointerType: 'mouse', button: 0, ctrlKey: true }, false],
  ])('reads %s', (_name, press, isStart) => {
    expect(isDragStart({ isPrimary: true, ...press })).toBe(isStart);
  });
});

describe('isFinger', () => {
  it.each([
    ['touch', true],
    ['mouse', false],
    ['pen', false],
    ['', false],
  ])('reads %j', (pointerType, isTouch) => {
    expect(isFinger({ pointerType })).toBe(isTouch);
  });
});

describe('vibrateOnLift', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'vibrate');
  });

  it('vibrates for a short time', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });

    vibrateOnLift();

    expect(vibrate).toHaveBeenCalledExactlyOnceWith(20);
  });

  it('does nothing on a device that cannot', () => {
    expect(() => {
      vibrateOnLift();
    }).not.toThrow();
  });
});

describe('getSideScroll', () => {
  const area = { left: 100, right: 700, top: 200, bottom: 900 };

  it.each([
    ['its left edge', { x: 147, y: 500 }, -12],
    ['its middle', { x: 400, y: 500 }, 0],
    ['its right edge', { x: 653, y: 500 }, 12],
    ['a point above it', { x: 110, y: 199 }, 0],
    ['a point beside it', { x: 720, y: 500 }, 0],
  ])('scrolls an area near %s', (_name, point, step) => {
    expect(getSideScroll({ point, area, windowWidth: 1000 })).toBe(step);
  });

  it('takes the edge of the window when it cuts the area', () => {
    expect(getSideScroll({ point: { x: 460, y: 500 }, area, windowWidth: 500 })).toBe(12);
    expect(
      getSideScroll({ point: { x: 40, y: 500 }, area: { ...area, left: -80 }, windowWidth: 800 }),
    ).toBe(-12);
  });
});

describe('getEdgeScroll', () => {
  it.each([
    [0, -12],
    [47, -12],
    [48, 0],
    [400, 0],
    [752, 0],
    [753, 12],
    [900, 12],
  ])('scrolls from %i px of a window of 800 px by %i px', (y, step) => {
    expect(getEdgeScroll({ position: y, length: 800 })).toBe(step);
  });
});

describe('swallowNextClick', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('drops one click, and only that one', () => {
    const onClick = vi.fn();
    document.body.addEventListener('click', onClick);

    swallowNextClick();
    document.body.click();
    expect(onClick).not.toHaveBeenCalled();
    document.body.click();

    expect(onClick).toHaveBeenCalledOnce();
    document.body.removeEventListener('click', onClick);
  });

  it('leaves a later click alone when the release sent none', () => {
    const onClick = vi.fn();
    document.body.addEventListener('click', onClick);

    swallowNextClick();
    vi.runAllTimers();
    document.body.click();

    expect(onClick).toHaveBeenCalledOnce();
    document.body.removeEventListener('click', onClick);
  });
});
