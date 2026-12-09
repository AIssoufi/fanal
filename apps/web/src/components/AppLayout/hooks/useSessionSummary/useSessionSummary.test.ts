import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../../api/session/store';
import { buildSessionResponse } from '../../../../test/session';
import { useSessionSummary } from './useSessionSummary';

/** Summary of the demo session, as the navigation shows it. */
const DEMO_SUMMARY = { userName: 'Camille Roux', workspaceName: 'Maison Lumen', role: 'admin' };

describe('useSessionSummary', () => {
  it('gives nothing without a session', () => {
    const { result } = renderHook(() => useSessionSummary());

    expect(result.current).toBeUndefined();
  });

  it('gives the names of the open session', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse() });

    const { result } = renderHook(() => useSessionSummary());

    expect(result.current).toEqual(DEMO_SUMMARY);
  });

  it('follows a session that opens after the first render', () => {
    const { result } = renderHook(() => useSessionSummary());

    act(() => {
      sessionStore.getState().openSession({
        response: buildSessionResponse({
          user: {
            id: 'u2',
            email: 'hugo@maisonlumen.fr',
            name: 'Hugo Lefèvre',
            is_demo: false,
            has_password: true,
          },
        }),
      });
    });

    expect(result.current?.userName).toBe('Hugo Lefèvre');
  });

  it('keeps the names of the session once it expires', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse() });
    const { result } = renderHook(() => useSessionSummary());

    act(() => {
      sessionStore.getState().expireSession();
    });

    expect(result.current).toEqual(DEMO_SUMMARY);
  });

  it('gives nothing once the session is closed', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse() });
    const { result } = renderHook(() => useSessionSummary());

    act(() => {
      sessionStore.getState().closeSession();
    });

    expect(result.current).toBeUndefined();
  });

  it('keeps the same summary while the session does not change', () => {
    sessionStore.getState().openSession({ response: buildSessionResponse() });
    const { result, rerender } = renderHook(() => useSessionSummary());
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});
