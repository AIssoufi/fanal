import { cleanup, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useLayoutEffect, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { touchHold } from '../../styles/touchHold.css';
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

  it('calls the functions of the render that shows the item held, for a movement at once', () => {
    const onMove = vi.fn<(isHeld: boolean) => void>();

    /** An item that the pointer moves as soon as the page shows it held. */
    function HeldItem() {
      const [isHeld, setIsHeld] = useState(false);
      const press = usePointerDrag<string>({
        onLift: () => {
          setIsHeld(true);
          return true;
        },
        onMove: () => {
          onMove(isHeld);
        },
        onDrop: vi.fn(),
        onCancel: vi.fn(),
      });
      useLayoutEffect(() => {
        if (isHeld) {
          fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 120, clientY: 100 });
        }
      }, [isHeld]);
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
    render(<HeldItem />);

    pressAndMove(screen.getByRole('button'), 6);

    expect(onMove).toHaveBeenLastCalledWith(true);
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
    expect(onLift).toHaveBeenCalledExactlyOnceWith({
      item: 'post',
      start: { x: 100, y: 100 },
      isTouch: false,
    });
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

  it('ignores the secondary button', () => {
    const { item, onLift } = renderItem();
    const press = { ...PRESSED_MOUSE, button: 2, buttons: 2 };

    fireEvent.pointerDown(item, press);
    fireEvent.pointerMove(window, { ...press, clientX: 90 });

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

/** The first finger on the screen. */
const FINGER = { pointerId: 5, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1 };

/** Presses an item with a finger at 100, 100. */
function touch(item: HTMLElement) {
  fireEvent.pointerDown(item, { ...FINGER, clientX: 100, clientY: 100 });
}

/** Moves the finger to the right, by some pixels from where it was pressed. */
function slide(distance: number) {
  fireEvent.pointerMove(window, { ...FINGER, clientX: 100 + distance, clientY: 100 });
}

describe('usePointerDrag, with a finger', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'vibrate');
  });

  it('holds the item after 400 ms, with a vibration, then follows and drops', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    const { item, onLift, onMove, onDrop, onClick } = renderItem();

    touch(item);
    vi.advanceTimersByTime(399);
    expect(onLift).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onLift).toHaveBeenCalledExactlyOnceWith({
      item: 'post',
      start: { x: 100, y: 100 },
      isTouch: true,
    });
    expect(vibrate).toHaveBeenCalledOnce();
    slide(60);
    expect(onMove).toHaveBeenLastCalledWith({ x: 160, y: 100 });
    fireEvent.pointerUp(item, { ...FINGER, buttons: 0, clientX: 160, clientY: 100 });
    fireEvent.click(item);

    expect(onDrop).toHaveBeenCalledExactlyOnceWith({ x: 160, y: 100 });
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each([
    ['is dropped', () => fireEvent.pointerUp(window, { ...FINGER, buttons: 0 })],
    ['is taken by the system', () => fireEvent.pointerCancel(window, FINGER)],
    ['loses its item', cleanup],
  ])('selects no text of the page while the item is held, until it %s', (_name, end) => {
    const { item } = renderItem();
    const page = document.documentElement;

    touch(item);
    expect(page).not.toHaveClass(touchHold);
    vi.advanceTimersByTime(400);
    expect(page).toHaveClass(touchHold);
    end();

    expect(page).not.toHaveClass(touchHold);
  });

  it('allows 8 px of movement during the press', () => {
    const { item, onLift } = renderItem();

    touch(item);
    slide(8);
    vi.advanceTimersByTime(400);

    expect(onLift).toHaveBeenCalledOnce();
  });

  it('leaves the page to scroll after 9 px, even for a finger that then stays', () => {
    const { item, onLift } = renderItem();

    touch(item);
    slide(9);
    expect(fireEvent(item, createEvent.touchMove(item))).toBe(true);
    vi.advanceTimersByTime(1000);

    expect(onLift).not.toHaveBeenCalled();
  });

  it('leaves a short tap alone', () => {
    const { item, onLift, onClick } = renderItem();

    touch(item);
    vi.advanceTimersByTime(200);
    fireEvent.pointerUp(item, { ...FINGER, buttons: 0 });
    fireEvent.click(item);
    vi.advanceTimersByTime(1000);

    expect(onClick).toHaveBeenCalledOnce();
    expect(onLift).not.toHaveBeenCalled();
  });

  it('keeps the page still once the item is held, not before', () => {
    const { item } = renderItem();
    const touchMove = () => fireEvent(item, createEvent.touchMove(item));

    touch(item);
    expect(touchMove()).toBe(true);
    vi.advanceTimersByTime(400);
    expect(touchMove()).toBe(false);
    fireEvent.pointerUp(item, { ...FINGER, buttons: 0 });
    expect(touchMove()).toBe(true);
  });

  it('keeps the menu and the selection of the browser away during the press', () => {
    const { item } = renderItem();
    const openMenu = () => fireEvent.contextMenu(item);
    const select = () => fireEvent(item, new Event('selectstart', { cancelable: true }));

    expect(openMenu()).toBe(true);
    touch(item);
    expect(openMenu()).toBe(false);
    expect(select()).toBe(false);
    fireEvent.pointerUp(item, { ...FINGER, buttons: 0 });
    expect(openMenu()).toBe(true);
  });

  it('says why an item cannot be held once, without a vibration nor a click', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    const { item, onLift, onDrop, onClick } = renderItem(false);

    touch(item);
    vi.advanceTimersByTime(1000);
    fireEvent.pointerUp(item, { ...FINGER, buttons: 0 });
    fireEvent.click(item);

    expect(onLift).toHaveBeenCalledOnce();
    expect(vibrate).not.toHaveBeenCalled();
    expect(onDrop).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each([
    [
      'a second finger comes',
      () => fireEvent.pointerDown(window, { ...FINGER, pointerId: 6, isPrimary: false }),
    ],
    ['the system takes the touch', () => fireEvent.pointerCancel(window, FINGER)],
    ['the window loses the focus', () => fireEvent.blur(window)],
    [
      'the page is hidden, as by a call',
      () => {
        vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
        fireEvent(document, new Event('visibilitychange'));
      },
    ],
  ])('gives up when %s', (_name, interrupt) => {
    const { item, onLift, onCancel, onDrop } = renderItem();

    touch(item);
    vi.advanceTimersByTime(400);
    interrupt();
    fireEvent.pointerUp(item, { ...FINGER, buttons: 0 });
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onDrop).not.toHaveBeenCalled();

    vi.restoreAllMocks();
    onLift.mockClear();
    touch(item);
    interrupt();
    vi.advanceTimersByTime(1000);
    expect(onLift).not.toHaveBeenCalled();
  });

  it('goes on when the page shows again', () => {
    const { item, onCancel } = renderItem();

    touch(item);
    vi.advanceTimersByTime(400);
    fireEvent(document, new Event('visibilitychange'));

    expect(onCancel).not.toHaveBeenCalled();
  });

  it('holds nothing once the component is gone', () => {
    const { item, onLift, unmount } = renderItem();

    touch(item);
    unmount();
    vi.advanceTimersByTime(1000);

    expect(onLift).not.toHaveBeenCalled();
  });
});
