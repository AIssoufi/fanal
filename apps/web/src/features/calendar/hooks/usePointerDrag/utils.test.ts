import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getEdgeScroll, isDragStart, swallowNextClick } from './utils';

describe('isDragStart', () => {
  it.each([
    ['a mouse', { pointerType: 'mouse', button: 0, ctrlKey: false }, true],
    ['a pen', { pointerType: 'pen', button: 0, ctrlKey: false }, true],
    ['a finger', { pointerType: 'touch', button: 0, ctrlKey: false }, false],
    ['the secondary button', { pointerType: 'mouse', button: 2, ctrlKey: false }, false],
    ['a click with Control', { pointerType: 'mouse', button: 0, ctrlKey: true }, false],
  ])('reads %s', (_name, press, isStart) => {
    expect(isDragStart(press)).toBe(isStart);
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
    expect(getEdgeScroll({ y, height: 800 })).toBe(step);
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
