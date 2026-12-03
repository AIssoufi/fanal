import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { renderWithRouter } from '../../test/router';
import { NotFoundPage } from './NotFoundPage';

describe('NotFoundPage', () => {
  it('says the page does not exist and sets the tab title', async () => {
    await renderWithRouter({ ui: <NotFoundPage /> });

    const main = screen.getByRole('main');
    expect(
      within(main).getByRole('heading', { level: 1, name: 'Cette page n’existe pas' }),
    ).toBeInTheDocument();
    expect(main).toHaveTextContent(
      'L’adresse est peut-être mal saisie, ou la publication a été supprimée par un membre de l’équipe.',
    );
    expect(document.title).toBe('Fanal, page introuvable');
  });

  it('hides the "404" drawing from assistive technologies', async () => {
    await renderWithRouter({ ui: <NotFoundPage /> });

    expect(screen.getByText('404').parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('leads back to the dashboard and to the calendar', async () => {
    await renderWithRouter({ ui: <NotFoundPage />, path: '/inconnue' });

    expect(screen.getByRole('link', { name: 'Fanal, tableau de bord' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.getByRole('link', { name: 'Retour au tableau de bord' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.getByRole('link', { name: 'Ouvrir le calendrier' })).toHaveAttribute(
      'href',
      '/calendrier',
    );
  });

  it('has no axe violation', async () => {
    const { container } = await renderWithRouter({ ui: <NotFoundPage /> });

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
