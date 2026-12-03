import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TOAST_DURATION_MS } from '../../constants';
import type { ToastEntry } from '../../types';
import { ToastItem } from './ToastItem';

/** A confirmation that the user can undo. */
const SAVED: ToastEntry = {
  id: 'toast-1',
  message: 'Brouillon enregistré',
  actionLabel: 'Annuler',
};

/** An error that the user can retry. */
const FAILED: ToastEntry = {
  id: 'toast-2',
  tone: 'error',
  message: 'Impossible d’enregistrer le brouillon.',
  actionLabel: 'Réessayer',
  onAction: () => undefined,
};

/**
 * Lets the time of the toasts run.
 *
 * @param ms Milliseconds to let run.
 */
function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('ToastItem', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing without props', () => {
    const { container } = render(<ToastItem />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows a confirmation politely', () => {
    render(<ToastItem toast={SAVED} />);

    expect(screen.getByRole('status')).toHaveTextContent('Brouillon enregistré');
  });

  it('takes a confirmation away once its time is over', () => {
    const onDismiss = vi.fn();
    render(<ToastItem toast={SAVED} onDismiss={onDismiss} />);

    wait(TOAST_DURATION_MS - 1);
    expect(onDismiss).not.toHaveBeenCalled();

    wait(1);
    expect(onDismiss).toHaveBeenCalledWith('toast-1');
  });

  it('keeps an error until its action is pressed', () => {
    const onDismiss = vi.fn();
    const onAction = vi.fn();
    render(<ToastItem toast={{ ...FAILED, onAction }} onDismiss={onDismiss} />);

    wait(TOAST_DURATION_MS * 3);
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible d’enregistrer le brouillon.');
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith('toast-2');
  });

  it('runs the action of a confirmation, then takes it away', () => {
    const onDismiss = vi.fn();
    const onAction = vi.fn();
    render(<ToastItem toast={{ ...SAVED, onAction }} onDismiss={onDismiss} />);

    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith('toast-1');
  });

  it('takes the toast away even when its action has no handler', () => {
    const onDismiss = vi.fn();
    render(<ToastItem toast={SAVED} onDismiss={onDismiss} />);

    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(onDismiss).toHaveBeenCalledWith('toast-1');
  });

  it('pauses while the user points at the toast, then gives the whole time again', () => {
    const onDismiss = vi.fn();
    render(<ToastItem toast={SAVED} onDismiss={onDismiss} />);
    const toast = screen.getByRole('status');

    fireEvent.mouseEnter(toast);
    wait(TOAST_DURATION_MS * 2);
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.mouseLeave(toast);
    wait(TOAST_DURATION_MS - 1);
    expect(onDismiss).not.toHaveBeenCalled();
    wait(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('pauses while the focus is in the toast', () => {
    const onDismiss = vi.fn();
    render(<ToastItem toast={SAVED} onDismiss={onDismiss} />);
    const action = screen.getByRole('button', { name: 'Annuler' });

    act(() => {
      action.focus();
    });
    wait(TOAST_DURATION_MS * 2);
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => {
      action.blur();
    });
    wait(TOAST_DURATION_MS);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('lets an error without an action go away by itself', () => {
    const onDismiss = vi.fn();
    const toast = { ...FAILED, actionLabel: '' };
    render(<ToastItem toast={toast} onDismiss={onDismiss} />);

    wait(TOAST_DURATION_MS);

    expect(onDismiss).toHaveBeenCalledWith('toast-2');
  });

  it('does not throw when its time is over without a handler', () => {
    render(<ToastItem toast={SAVED} />);

    expect(() => {
      wait(TOAST_DURATION_MS);
    }).not.toThrow();
  });
});
