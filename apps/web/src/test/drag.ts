import { fireEvent, waitFor } from '@testing-library/react';
import { expect } from 'vitest';

/** A mouse whose primary button is down. */
const MOUSE = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1 };

/** The first finger on the screen. */
const FINGER = { ...MOUSE, pointerId: 5, pointerType: 'touch' };

/** Where a post is pressed. */
const PRESS_POINT = { clientX: 100, clientY: 100 };

/** Where a post is held, whatever the element that the test puts under it. */
const HELD_POINT = { clientX: 200, clientY: 200 };

/** Drags the posts of a rendered calendar, with a mouse or a finger. */
export interface TestDrag {
  /** Holds the post of this link, without any target yet. */
  lift: (link: HTMLElement) => Promise<void>;
  /** Moves the post held over an element, or out of every target. */
  aimAt: (element?: Element) => void;
  /** Releases the post held, with the click that the browser may send after. */
  release: () => void;
}

/**
 * Finds the link of a post by its title.
 *
 * @param title The title.
 * @returns The link, or `undefined` when no link shows the post.
 */
export function findPostByTitle(title: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>('[data-post-id]')].find((link) =>
    link.textContent.includes(title),
  );
}

/**
 * Finds the link of a post by its title, or fails.
 *
 * @param title The title.
 * @returns The link.
 */
export function getPostByTitle(title: string): HTMLElement {
  const link = findPostByTitle(title);
  if (!link) {
    throw new Error(`No post ${title}.`);
  }
  return link;
}

/**
 * Finds the place of a day where a post may drop, or fails.
 *
 * @param date The day, `YYYY-MM-DD`.
 * @returns Its element.
 */
export function getDropDayElement(date: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-drop-day="${date}"]`);
  if (!element) {
    throw new Error(`No day ${date}.`);
  }
  return element;
}

/**
 * Reads the live region of the drag.
 *
 * @returns What screen readers say, empty when there is nothing to say.
 */
export function readAnnouncement(): string {
  return document.querySelector('p[aria-live="polite"]')?.textContent ?? '';
}

/**
 * Gives the gestures of a drag. The test removes `document.elementsFromPoint`, which jsdom lacks,
 * once done.
 *
 * @param pointer What holds the post.
 * @returns The steps of the drag.
 */
export function createTestDrag(pointer: 'mouse' | 'finger'): TestDrag {
  const isFinger = pointer === 'finger';
  const pressed = isFinger ? FINGER : MOUSE;
  return {
    lift: async (link) => {
      document.elementsFromPoint = () => [];
      fireEvent.pointerDown(link, { ...pressed, ...PRESS_POINT });
      if (!isFinger) {
        fireEvent.pointerMove(window, { ...pressed, clientX: 110, clientY: 100 });
      }
      // The finger waits for the end of the long press.
      await waitFor(() => {
        expect(readAnnouncement()).toContain('déplacement commencé');
      });
    },
    aimAt: (element) => {
      document.elementsFromPoint = () => (element ? [element] : []);
      fireEvent.pointerMove(window, { ...pressed, ...HELD_POINT });
    },
    release: () => {
      fireEvent.pointerUp(window, { ...pressed, buttons: 0, ...HELD_POINT });
      fireEvent.click(document.body);
    },
  };
}

/** Sends one more finger on the screen, which interrupts a drag. */
export function pressSecondFinger(): void {
  fireEvent.pointerDown(document.body, { ...FINGER, pointerId: 6, isPrimary: false });
}
