import { render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ApiError } from '../../api/ApiError';
import { DEMO_ACCOUNT_LOCKED_PROBLEM, PROBLEM_TYPE_BASE } from '../../api/constants';
import { ToastProvider } from '../../components/ToastProvider/ToastProvider';
import { useDemoLockToast } from './useDemoLockToast';

/** Sentence of the API that refuses the change. */
const SENTENCE = 'Les rôles ne se changent pas. Rien n’est changé.';

/** Refusal of the demo, as the API client throws it. */
const REFUSAL = new ApiError({
  status: 403,
  problem: { type: `${PROBLEM_TYPE_BASE}${DEMO_ACCOUNT_LOCKED_PROBLEM}`, detail: SENTENCE },
});

/** Props of {@link ShowButton}. */
interface ShowButtonProps {
  /** Error to show. */
  error: unknown;
}

/** Button that shows an error with the hook, and tells in its name whether it was a refusal. */
function ShowButton({ error }: ShowButtonProps) {
  const showDemoLock = useDemoLockToast();
  return (
    <button
      type="button"
      onClick={(event) => {
        event.currentTarget.textContent = showDemoLock(error) ? 'refusal' : 'something else';
      }}
    >
      Show
    </button>
  );
}

describe('useDemoLockToast', () => {
  it('shows the sentence of the API, which « Fermer » takes away', async () => {
    render(
      <ToastProvider>
        <ShowButton error={REFUSAL} />
      </ToastProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Show' }));

    expect(screen.getByRole('button', { name: 'refusal' })).toBeInTheDocument();
    expect(await screen.findByText(SENTENCE)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    await waitFor(() => {
      expect(screen.queryByText(SENTENCE)).toBeNull();
    });
  });

  it.each([
    ['another error of the API', new ApiError({ status: 500 })],
    ['a request that never arrived', new TypeError('Failed to fetch')],
    ['no error', undefined],
  ])('leaves %s to the caller, without a toast', async (_case, error) => {
    render(
      <ToastProvider>
        <ShowButton error={error} />
      </ToastProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Show' }));

    expect(screen.getByRole('button', { name: 'something else' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Fermer' })).toBeNull();
  });

  it('keeps the same callback between two renders', () => {
    const { result, rerender } = renderHook(() => useDemoLockToast());
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});
