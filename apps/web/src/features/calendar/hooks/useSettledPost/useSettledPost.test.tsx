import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LANDING_X_VAR, LANDING_Y_VAR } from './constants';
import { useSettledPost } from './useSettledPost';
import { landing } from './useSettledPost.css';
import { canTakeFocus } from './utils';

/**
 * Renders a calendar of one post.
 *
 * @param options Whether the link of the post is in a row, as in the list of a day.
 * @returns The link of the post and the function to call once it is let go.
 */
function renderCalendar({ hasRow = false } = {}) {
  let settle: ReturnType<typeof useSettledPost> = () => undefined;

  /** A calendar of one post, « first », beside a button. */
  function Calendar() {
    settle = useSettledPost();
    const post = (
      <a href="#first" data-post-id="first">
        Portrait de verrier
      </a>
    );
    return (
      <>
        {hasRow ? <div data-post-card="">{post}</div> : post}
        <button type="button">Autre</button>
      </>
    );
  }

  render(<Calendar />);
  return {
    link: screen.getByRole('link'),
    settle: (settled: Parameters<typeof settle>[0]) => {
      act(() => {
        settle(settled);
      });
    },
  };
}

describe('useSettledPost', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('gives the focus to the post, and moves its card from where it was let go', () => {
    const { link, settle } = renderCalendar();
    vi.spyOn(link, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 200, 90, 80));

    settle({ postId: 'first', from: new DOMRect(150, 180, 90, 80) });

    expect(link).toHaveFocus();
    expect(link).toHaveClass(landing);
    expect(link.style.getPropertyValue(LANDING_X_VAR)).toBe('50px');
    expect(link.style.getPropertyValue(LANDING_Y_VAR)).toBe('-20px');
    fireEvent.animationEnd(link);
    expect(link).not.toHaveClass(landing);
  });

  it('only gives the focus to a post put back from nowhere, each time', () => {
    const { link, settle } = renderCalendar();

    settle({ postId: 'first' });
    expect(link).toHaveFocus();
    expect(link).not.toHaveClass(landing);
    link.blur();
    settle({ postId: 'first' });

    expect(link).toHaveFocus();
  });

  it('moves the whole row of a post, whose link takes the focus', () => {
    const { link, settle } = renderCalendar({ hasRow: true });

    settle({ postId: 'first', from: new DOMRect(150, 180, 90, 80) });

    expect(link).toHaveFocus();
    expect(link.parentElement).toHaveClass(landing);
    expect(link).not.toHaveClass(landing);
  });

  it('moves the line of a post that has no link, and leaves the focus', () => {
    const { settle } = renderCalendar();
    const line = document.createElement('span');
    line.dataset.postLine = 'second';
    document.body.append(line);

    settle({ postId: 'second', from: new DOMRect(150, 180, 90, 80) });

    expect(line).toHaveClass(landing);
    expect(document.body).toHaveFocus();
    line.remove();
  });

  it('does nothing for a post that the calendar does not show', () => {
    const { settle } = renderCalendar();

    settle({ postId: 'gone', from: new DOMRect() });

    expect(document.body).toHaveFocus();
  });
});

describe('canTakeFocus', () => {
  it('takes the focus from nowhere or from the post, never from elsewhere', () => {
    const { link } = renderCalendar();

    expect(canTakeFocus('first')).toBe(true);
    link.focus();
    expect(canTakeFocus('first')).toBe(true);
    screen.getByRole('button').focus();
    expect(canTakeFocus('first')).toBe(false);
  });
});
