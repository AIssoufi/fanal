import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { usePointerDrag, type UsePointerDragParams } from './usePointerDrag';

/** A mouse whose primary button is down. */
const PRESSED_MOUSE = { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 };

/**
 * Renders an item that can be dragged.
 *
 * @param isHeld Whether the item can be held.
 * @returns The functions called at each step, the item and how to take it away.
 */
function renderItem(isHeld = true) {
  const steps = {
    onLift: vi.fn<UsePointerDragParams<string>['onLift']>(() => isHeld),
    onMove: vi.fn<UsePointerDragParams<string>['onMove']>(),
    onDrop: vi.fn<UsePointerDragParams<string>['onDrop']>(),
    onCancel: vi.fn(),
    onClick: vi.fn(),
  };
  const { onClick, ...params } = steps;

  /** An item, pressed to be dragged. */
  function Item() {
    const press = usePointerDrag<string>(params);
    return (
      <button
        type="button"
        onClick={onClick}
        onPointerDown={(event) => {
          press({ event, item: 'post' });
        }}
      >
        Item
      </button>
    );
  }

  const { unmount } = render(<Item />);
  return { ...steps, item: screen.getByRole('button'), unmount };
}

/**
 * Presses an item at 100, 100, then moves the pointer to the right.
 *
 * @param item The item.
 * @param distance Movement, in pixels.
 */
function pressAndMove(item: HTMLElement, distance: number) {
  fireEvent.pointerDown(item, { ...PRESSED_MOUSE, clientX: 100, clientY: 100 });
  fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 100 + distance, clientY: 100 });
}

describe('usePointerDrag', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts after 6 px, and a shorter movement stays a click', () => {
    const { item, onLift, onDrop, onClick } = renderItem();

    pressAndMove(item, 5);
    expect(onLift).not.toHaveBeenCalled();
    fireEvent.pointerUp(item, { ...PRESSED_MOUSE, buttons: 0 });
    fireEvent.click(item);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onDrop).not.toHaveBeenCalled();

    pressAndMove(item, 6);
    expect(onLift).toHaveBeenCalledExactlyOnceWith('post', { x: 100, y: 100 });
  });

  it('drops where the pointer is released, and swallows the click that follows', () => {
    const { item, onMove, onDrop, onClick } = renderItem();

    pressAndMove(item, 50);
    expect(onMove).toHaveBeenLastCalledWith({ x: 150, y: 100 });
    fireEvent.pointerUp(item, { ...PRESSED_MOUSE, buttons: 0, clientX: 160, clientY: 110 });
    fireEvent.click(item);

    expect(onDrop).toHaveBeenCalledExactlyOnceWith({ x: 160, y: 110 });
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each([
    ['a finger', { pointerType: 'touch' }],
    ['the secondary button', { button: 2, buttons: 2 }],
  ])('ignores %s', (_name, press) => {
    const { item, onLift } = renderItem();

    fireEvent.pointerDown(item, { ...PRESSED_MOUSE, ...press });
    fireEvent.pointerMove(window, { ...PRESSED_MOUSE, ...press, clientX: 90 });

    expect(onLift).not.toHaveBeenCalled();
  });

  it('gives up with Escape, which goes no further, and the release does nothing', () => {
    const { item, onCancel, onDrop, onClick } = renderItem();
    const onKeyDown = vi.fn();
    document.body.addEventListener('keydown', onKeyDown);

    pressAndMove(item, 50);
    fireEvent.keyDown(document.body, { key: 'a' });
    expect(onKeyDown).toHaveBeenCalledOnce();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 300 });
    fireEvent.pointerUp(item, { ...PRESSED_MOUSE, buttons: 0 });
    fireEvent.click(item);

    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onDrop).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
    document.body.removeEventListener('keydown', onKeyDown);
  });

  it('leaves Escape to the page before the drag starts', () => {
    const { item, onCancel } = renderItem();
    const onKeyDown = vi.fn();
    document.body.addEventListener('keydown', onKeyDown);

    pressAndMove(item, 2);
    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
    document.body.removeEventListener('keydown', onKeyDown);
  });

  it.each([
    ['the system takes the pointer', () => fireEvent.pointerCancel(window, PRESSED_MOUSE)],
    ['the window loses the focus', () => fireEvent.blur(window)],
    [
      'the button was released out of the window',
      () => fireEvent.pointerMove(window, { ...PRESSED_MOUSE, buttons: 0 }),
    ],
  ])('gives up when %s', (_name, interrupt) => {
    const { item, onCancel, onDrop } = renderItem();

    pressAndMove(item, 50);
    interrupt();
    fireEvent.pointerUp(item, { ...PRESSED_MOUSE, buttons: 0 });

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onDrop).not.toHaveBeenCalled();
  });

  it('ends there when the item cannot be held, its click swallowed', () => {
    const { item, onLift, onMove, onDrop, onCancel, onClick } = renderItem(false);

    pressAndMove(item, 50);
    fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 300 });
    fireEvent.pointerUp(item, { ...PRESSED_MOUSE, buttons: 0 });
    fireEvent.click(item);

    expect(onLift).toHaveBeenCalledOnce();
    expect(onMove).not.toHaveBeenCalled();
    expect(onDrop).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('ignores another pointer', () => {
    const { item, onMove, onDrop } = renderItem();

    pressAndMove(item, 50);
    onMove.mockClear();
    fireEvent.pointerMove(window, { ...PRESSED_MOUSE, pointerId: 2, clientX: 400 });
    fireEvent.pointerUp(window, { ...PRESSED_MOUSE, pointerId: 2, buttons: 0 });

    expect(onMove).not.toHaveBeenCalled();
    expect(onDrop).not.toHaveBeenCalled();
  });

  it('keeps the browser from dragging the link and selecting text, during the press only', () => {
    const { item } = renderItem();
    const drag = () => fireEvent(item, createEvent.dragStart(item));

    expect(drag()).toBe(true);
    pressAndMove(item, 2);
    expect(drag()).toBe(false);
    fireEvent.pointerUp(item, { ...PRESSED_MOUSE, buttons: 0 });
    expect(drag()).toBe(true);
  });

  it('keeps the page from scrolling under a pen, not under a mouse', () => {
    const { item } = renderItem();
    const touchMove = () => fireEvent(item, createEvent.touchMove(item));

    pressAndMove(item, 2);
    expect(touchMove()).toBe(true);
    fireEvent.pointerUp(item, { ...PRESSED_MOUSE, buttons: 0 });
    fireEvent.pointerDown(item, { ...PRESSED_MOUSE, pointerType: 'pen' });
    expect(touchMove()).toBe(false);
  });

  it('scrolls the page near its bottom, and aims again as it scrolls', async () => {
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
    const { item, onMove } = renderItem();

    fireEvent.pointerDown(item, { ...PRESSED_MOUSE, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, {
      ...PRESSED_MOUSE,
      clientX: 100,
      clientY: window.innerHeight - 10,
    });
    await vi.waitFor(() => {
      expect(scrollBy).toHaveBeenCalledWith(0, 12);
    });
    onMove.mockClear();
    fireEvent.scroll(window);
    expect(onMove).toHaveBeenCalledWith({ x: 100, y: window.innerHeight - 10 });

    fireEvent.keyDown(window, { key: 'Escape' });
    scrollBy.mockClear();
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('stops with the component', () => {
    const { item, onMove, onCancel, unmount } = renderItem();

    pressAndMove(item, 50);
    onMove.mockClear();
    unmount();
    fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 300 });

    expect(onMove).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('scrolls a wide grid while the item is held near its side', async () => {
    const area = document.createElement('div');
    area.getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
    /** An item over the grid. */
    function Item() {
      const press = usePointerDrag<string>({
        onLift: () => true,
        onMove: vi.fn(),
        onDrop: vi.fn(),
        onCancel: vi.fn(),
        sideScrollRef: { current: area },
      });
      return (
        <button
          type="button"
          onPointerDown={(event) => {
            press({ event, item: 'post' });
          }}
        >
          Item
        </button>
      );
    }
    render(<Item />);

    pressAndMove(screen.getByRole('button'), 170);

    await waitFor(() => {
      expect(area.scrollLeft).toBeGreaterThan(0);
    });
    fireEvent.pointerUp(window, { ...PRESSED_MOUSE, buttons: 0 });
  });
});
