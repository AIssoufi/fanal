import { act, renderHook } from '@testing-library/react';
import { getService } from 'storybook/preview-api';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useComponentDocgen } from './useComponentDocgen';

vi.mock('storybook/preview-api', () => ({ getService: vi.fn() }));

/** A state of the query of the service, as Storybook sends it. */
interface FakeQueryState {
  data: { argTypes?: unknown } | undefined;
  isInitialLoading: boolean;
}

/** ArgTypes of Button, trimmed. */
const ARG_TYPES = { isLoading: { table: { type: { summary: 'boolean' } } } };

/**
 * Replaces the docgen service of Storybook by a fake whose query the test drives.
 *
 * @returns The subscription spy, the unsubscription spy and a function that sends a state.
 */
function fakeDocgenService() {
  let listener: (state: FakeQueryState) => void = () => undefined;
  const unsubscribe = vi.fn();
  const subscribe = vi.fn((_input: { id: string }, callback: (state: FakeQueryState) => void) => {
    listener = callback;
    return unsubscribe;
  });
  vi.mocked(getService).mockReturnValue({ queries: { docgen: { subscribe } } });
  return {
    subscribe,
    unsubscribe,
    send: (state: FakeQueryState) => {
      act(() => {
        listener(state);
      });
    },
  };
}

afterEach(() => {
  vi.mocked(getService).mockReset();
});

describe('useComponentDocgen', () => {
  it('loads, then gives the argTypes of the component', () => {
    const { subscribe, send } = fakeDocgenService();

    const { result } = renderHook(() =>
      useComponentDocgen({ componentId: 'composants-actions-button' }),
    );

    expect(result.current).toEqual({ argTypes: undefined, isLoading: true });
    expect(getService).toHaveBeenCalledWith('core/docgen', { internal: true });
    expect(subscribe).toHaveBeenCalledWith(
      { id: 'composants-actions-button' },
      expect.any(Function),
    );

    send({ data: undefined, isInitialLoading: true });
    expect(result.current).toEqual({ argTypes: undefined, isLoading: true });

    send({ data: { argTypes: ARG_TYPES }, isInitialLoading: false });
    expect(result.current).toEqual({ argTypes: ARG_TYPES, isLoading: false });
  });

  it('gives no argTypes when the extraction finds none', () => {
    const { send } = fakeDocgenService();
    const { result } = renderHook(() => useComponentDocgen({ componentId: 'composants-x' }));

    send({ data: undefined, isInitialLoading: false });

    expect(result.current).toEqual({ argTypes: undefined, isLoading: false });
  });

  it('stops listening when it unmounts or changes component', () => {
    const { subscribe, unsubscribe } = fakeDocgenService();
    const { rerender, unmount } = renderHook(
      ({ componentId }) => useComponentDocgen({ componentId }),
      { initialProps: { componentId: 'composants-actions-button' } },
    );

    rerender({ componentId: 'composants-actions-iconbutton' });
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(subscribe).toHaveBeenLastCalledWith(
      { id: 'composants-actions-iconbutton' },
      expect.any(Function),
    );

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(2);
  });

  it('loads again for another component, without the answer of the first one', () => {
    const { send } = fakeDocgenService();
    const { result, rerender } = renderHook(
      ({ componentId }) => useComponentDocgen({ componentId }),
      { initialProps: { componentId: 'composants-actions-button' } },
    );
    send({ data: { argTypes: ARG_TYPES }, isInitialLoading: false });

    rerender({ componentId: 'composants-actions-iconbutton' });
    expect(result.current).toEqual({ argTypes: undefined, isLoading: true });

    send({ data: { argTypes: {} }, isInitialLoading: false });
    expect(result.current).toEqual({ argTypes: {}, isLoading: false });
  });

  it('gives no argTypes without a component, and never asks the service', () => {
    const { result } = renderHook(() => useComponentDocgen({}));

    expect(result.current).toEqual({ argTypes: undefined, isLoading: false });
    expect(getService).not.toHaveBeenCalled();
  });

  it('gives no argTypes when the service is missing', () => {
    vi.mocked(getService).mockImplementation(() => {
      throw new Error('No service core/docgen');
    });

    const { result } = renderHook(() => useComponentDocgen({ componentId: 'composants-x' }));

    expect(result.current).toEqual({ argTypes: undefined, isLoading: false });
  });
});
