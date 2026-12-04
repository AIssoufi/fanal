import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderApp } from '../../../test/router';
import { openTestSession } from '../../../test/session';

describe('CalendarRoute', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-03T08:00:00Z') });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(['', '?vue=mois', '?jour=2026-12-24'])('shows the month view for %j', async (search) => {
    await renderApp({ path: `/calendrier${search}` });

    expect(screen.getByRole('heading', { level: 1, name: 'Décembre 2026' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Calendrier du mois' })).toBeInTheDocument();
  });

  it('shows the week view for ?vue=semaine', async () => {
    await renderApp({ path: '/calendrier?vue=semaine&jour=2026-12-03' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Semaine du 30 novembre' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Semaine' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Calendrier du mois' })).toBeNull();
  });
});
