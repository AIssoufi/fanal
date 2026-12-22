import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { hiddenOnPhone } from '../../../styles/visibility.css';
import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
import { openDemoTestSession } from '../../../test/session';
import { DEMO_BANNER_TEXTS } from './constants';
import { DemoBanner } from './DemoBanner';

describe('DemoBanner', () => {
  it('tells, as a note named « Démo », that the demo is shared and comes back to zero', async () => {
    await renderWithRouter({ ui: <DemoBanner />, path: '/' });

    const banner = screen.getByRole('note', { name: 'Démo' });
    expect(banner.textContent).toContain(DEMO_BANNER_TEXTS.message);
    expect(within(banner).getByText(DEMO_BANNER_TEXTS.compactMessage)).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers « Créer mon compte » from a tablet only', async () => {
    await renderWithRouter({ ui: <DemoBanner />, path: '/' });

    const link = screen.getByRole('link', { name: 'Créer mon compte' });
    expect(link).toHaveAttribute('href', '/inscription');
    expect(link).toHaveClass(hiddenOnPhone);
  });

  it('leaves the demo for the sign-up page through « Créer mon compte »', async () => {
    const user = userEvent.setup();
    await openDemoTestSession();
    const { router } = await renderWithRouter({ ui: <DemoBanner />, path: '/calendrier' });

    await user.click(screen.getByRole('link', { name: 'Créer mon compte' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/inscription');
    });
    expect(sessionStore.getState().session).toBeNull();
  });

  it('has no axe violation', async () => {
    const { container } = await renderWithRouter({ ui: <DemoBanner />, path: '/' });

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
