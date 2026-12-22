import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useToast } from '../../hooks/useToast/useToast';
import { TOAST_DURATION_MS } from './constants';
import { ToastProvider } from './ToastProvider';
import type { ToastApi } from './types';

/** API of the toasts, read from inside the provider. */
let toasts: ToastApi;

/** The notifications area. */
function region() {
  return screen.getByRole('region', { name: 'Notifications' });
}

describe('ToastProvider', () => {
  it('renders the app, then an empty notifications area', () => {
    render(
      <ToastProvider>
        <h1>Brouillons</h1>
      </ToastProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Brouillons' })).toBeInTheDocument();
    expect(region()).toBeEmptyDOMElement();
  });

  it('renders an empty notifications area without props', () => {
    render(<ToastProvider />);

    expect(region()).toBeEmptyDOMElement();
  });
});

describe('ToastProvider toasts', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToast(), { wrapper: ToastProvider });
    toasts = result.current;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows a toast and gives its id', () => {
    let id = '';
    act(() => {
      id = toasts.showToast({ message: 'Brouillon enregistré' });
    });

    expect(id).toBe('toast-1');
    expect(within(region()).getByRole('status')).toHaveTextContent('Brouillon enregistré');
  });

  it('gives each toast its own id', () => {
    const ids: string[] = [];
    act(() => {
      ids.push(toasts.showToast({ message: 'Brouillon enregistré' }));
      ids.push(toasts.showToast({ message: 'Brouillon enregistré' }));
    });

    expect(ids).toEqual(['toast-1', 'toast-2']);
    expect(within(region()).getAllByRole('status')).toHaveLength(2);
  });

  it.each(['', '   ', undefined as unknown as string])(
    'does not show a toast with the message %j',
    (message) => {
      let id = 'unset';
      act(() => {
        id = toasts.showToast({ message });
      });

      expect(id).toBe('');
      expect(region()).toBeEmptyDOMElement();
    },
  );

  it('takes a confirmation away after five seconds', () => {
    act(() => {
      toasts.showToast({ message: 'Brouillon enregistré' });
    });

    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS);
    });

    expect(region()).toBeEmptyDOMElement();
  });

  it('takes a confirmation with « Annuler » away after five seconds too', () => {
    act(() => {
      toasts.showToast({
        message: 'Publication déplacée',
        actionLabel: 'Annuler',
        onAction: vi.fn(),
      });
    });
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    });
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(region()).toBeEmptyDOMElement();
  });

  it.each(['Réessayer', 'Fermer'])(
    'keeps an error with « %s » past five seconds',
    (actionLabel) => {
      act(() => {
        toasts.showToast({
          tone: 'error',
          message: 'Impossible de déplacer la publication.',
          actionLabel,
          onAction: vi.fn(),
        });
      });

      act(() => {
        vi.advanceTimersByTime(TOAST_DURATION_MS * 3);
      });

      expect(screen.getByRole('button', { name: actionLabel })).toBeInTheDocument();
    },
  );

  it('keeps an error until its action, then runs it', () => {
    const retry = vi.fn();
    act(() => {
      toasts.showToast({
        tone: 'error',
        message: 'Impossible d’enregistrer le brouillon.',
        actionLabel: 'Réessayer',
        onAction: retry,
      });
    });
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS * 3);
    });
    expect(within(region()).getByRole('alert')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(region()).toBeEmptyDOMElement();
  });

  it('dismisses a toast by its id, and ignores an unknown id', () => {
    let id = '';
    act(() => {
      id = toasts.showToast({ message: 'Brouillon enregistré' });
      toasts.showToast({ message: 'Publication programmée' });
    });

    act(() => {
      toasts.dismissToast('toast-9');
      toasts.dismissToast(id);
    });

    expect(within(region()).getByRole('status')).toHaveTextContent('Publication programmée');
  });
});
