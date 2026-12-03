import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useDocumentTitle } from './useDocumentTitle';

/** Title of the tab before each test. */
const INITIAL_TITLE = 'Fanal';

describe('useDocumentTitle', () => {
  beforeEach(() => {
    document.title = INITIAL_TITLE;
  });

  it('sets the title of the tab', () => {
    renderHook(() => {
      useDocumentTitle('Fanal, calendrier');
    });

    expect(document.title).toBe('Fanal, calendrier');
  });

  it('follows a new title', () => {
    const { rerender } = renderHook(
      ({ title }: { title: string }) => {
        useDocumentTitle(title);
      },
      { initialProps: { title: 'Fanal, calendrier' } },
    );

    rerender({ title: 'Fanal, brouillons' });

    expect(document.title).toBe('Fanal, brouillons');
  });

  it('trims the title', () => {
    renderHook(() => {
      useDocumentTitle('  Fanal, brouillons ');
    });

    expect(document.title).toBe('Fanal, brouillons');
  });

  it.each([undefined, null, '', '   ', 42])('leaves the title for %j', (title) => {
    renderHook(() => {
      useDocumentTitle(title);
    });

    expect(document.title).toBe(INITIAL_TITLE);
  });
});
