import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useForgotPasswordFlow } from './useForgotPasswordFlow';

describe('useForgotPasswordFlow', () => {
  it('starts on the request of a link without a token', () => {
    const { result } = renderHook(() => useForgotPasswordFlow());

    expect(result.current).toMatchObject({
      step: 'request',
      email: '',
      isLinkInvalid: false,
      hasMoved: false,
    });
  });

  it('starts on the new password with a token', () => {
    const { result } = renderHook(() => useForgotPasswordFlow({ token: 'mock-reset-1' }));

    expect(result.current).toMatchObject({ step: 'reset', hasMoved: false });
  });

  it('starts on the new password with an empty token, which the route never gives', () => {
    const { result } = renderHook(() => useForgotPasswordFlow({ token: '' }));

    expect(result.current.step).toBe('reset');
  });

  it('shows the sent link with its address', () => {
    const { result } = renderHook(() => useForgotPasswordFlow());

    act(() => {
      result.current.showSent('camille@maisonlumen.fr');
    });

    expect(result.current).toMatchObject({
      step: 'sent',
      email: 'camille@maisonlumen.fr',
      hasMoved: true,
    });
  });

  it('shows the saved password', () => {
    const { result } = renderHook(() => useForgotPasswordFlow({ token: 'mock-reset-1' }));

    act(() => {
      result.current.showDone();
    });

    expect(result.current).toMatchObject({ step: 'done', hasMoved: true });
  });

  it('goes back to the request of a link when the link no longer works', () => {
    const { result } = renderHook(() => useForgotPasswordFlow({ token: 'mock-reset-9' }));

    act(() => {
      result.current.showInvalidLink();
    });

    expect(result.current).toMatchObject({ step: 'request', isLinkInvalid: true, hasMoved: true });
  });

  it('forgets the invalid link once a new one is asked for', () => {
    const { result } = renderHook(() => useForgotPasswordFlow({ token: 'mock-reset-9' }));

    act(() => {
      result.current.showInvalidLink();
    });
    act(() => {
      result.current.showSent('camille@maisonlumen.fr');
    });

    expect(result.current).toMatchObject({ step: 'sent', isLinkInvalid: false });
  });

  it('keeps the same functions from one render to the next', () => {
    const { result, rerender } = renderHook(() => useForgotPasswordFlow());
    const { showSent, showDone, showInvalidLink } = result.current;

    rerender();

    expect(result.current.showSent).toBe(showSent);
    expect(result.current.showDone).toBe(showDone);
    expect(result.current.showInvalidLink).toBe(showInvalidLink);
  });
});
