import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
import { getSectionByHeading } from '../../../test/sections';
import { openTestSession, openViewerTestSession } from '../../../test/session';
import { DashboardPage } from './DashboardPage';

/** Thursday 3 December 2026, 09:00 in Paris, the day of the Dashboard mockup. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Tip of the Dashboard mockup, which the mocks give on its day. */
const MOCKUP_TIP =
  'Aucune publication n’est prévue le week-end du 12 décembre. Une vidéo courte sur TikTok le samedi garderait le fil actif.';

/**
 * Reads the key figures as « label: figure (line) ».
 *
 * @returns One text per figure, in order.
 */
function readFigures(): string[] {
  const figures = document.querySelectorAll('dl > div');
  return Array.from(figures, (figure) => {
    const [value = '', hint] = Array.from(
      figure.querySelectorAll('dd'),
      (item) => item.textContent,
    );
    const label = figure.querySelector('dt')?.textContent ?? '';
    return hint === undefined ? `${label}: ${value}` : `${label}: ${value} (${hint})`;
  });
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('greets the user on the day it is, with the links and the figures of the workspace', async () => {
    openTestSession();
    const { container } = await renderWithRouter({
      ui: (
        <main>
          <DashboardPage />
        </main>
      ),
    });

    expect(screen.getByText('Jeudi 3 décembre 2026')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour Camille' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voir le calendrier' })).toHaveAttribute(
      'href',
      '/calendrier',
    );
    expect(screen.getByRole('link', { name: 'Nouvelle publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
    expect(document.title).toBe('Fanal, tableau de bord');
    await waitFor(() => {
      expect(readFigures()).toEqual([
        'Programmées en décembre: 6 (dont 2 aujourd’hui)',
        'Brouillons: 4 (3 avec une date prévue)',
        'Publiées en novembre: 0',
        'Comptes connectés: 5 (1 à reconnecter bientôt)',
      ]);
    });
    expect(within(container).getAllByRole('term')).toHaveLength(4);
    await screen.findByRole('heading', { level: 2, name: 'Aujourd’hui' });
    const todayCard = getSectionByHeading({ name: 'Aujourd’hui' });
    expect(within(todayCard).getByText('2 publications programmées')).toBeInTheDocument();
    expect(
      within(todayCard)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      '12:00Portrait de verrierLinkedIn · ProgramméeModifier',
      '18:00Soufflage en directTikTok · ProgramméeModifier',
    ]);
    const weekCard = getSectionByHeading({ name: 'Cette semaine' });
    expect(within(weekCard).getAllByRole('listitem')).toHaveLength(5);
    await screen.findByRole('heading', { level: 2, name: 'À valider' });
    const pendingCard = getSectionByHeading({ name: 'À valider' });
    expect(within(pendingCard).getByText('2 publications')).toBeInTheDocument();
    expect(within(pendingCard).getAllByRole('heading', { level: 3 })).toHaveLength(2);
    const accountsCard = getSectionByHeading({ name: 'Comptes' });
    expect(accountsCard).toHaveTextContent(
      'La connexion au compte TikTok lumen.atelier expire dans 5 jours. Reconnecter',
    );
    expect(within(accountsCard).getByRole('link', { name: 'Reconnecter' })).toHaveAttribute(
      'href',
      '/comptes',
    );
    expect(within(accountsCard).getByText('4 autres comptes connectés et à jour.')).toBeVisible();
    expect(await screen.findByText(MOCKUP_TIP)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Conseil' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('sends the focus to the title once an admin approves a post from « À valider »', async () => {
    openTestSession();
    const user = userEvent.setup();
    await renderWithRouter({ ui: <DashboardPage /> });

    await screen.findByRole('heading', { level: 2, name: 'À valider' });
    const pendingCard = getSectionByHeading({ name: 'À valider' });
    const [approve] = within(pendingCard).getAllByRole('button', { name: 'Valider' });
    if (!approve) {
      throw new Error('« À valider » lacks « Valider ».');
    }
    await user.click(approve);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Bonjour Camille' })).toHaveFocus();
    });
    await waitFor(() => {
      expect(within(pendingCard).getByText('1 publication')).toBeInTheDocument();
    });
  });

  it('gives a viewer no link to a new post', async () => {
    await openViewerTestSession();
    await renderWithRouter({ ui: <DashboardPage /> });

    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour Inès' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voir le calendrier' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nouvelle publication' })).toBeNull();
    await waitFor(() => {
      expect(screen.getAllByRole('term')).toHaveLength(4);
    });
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Aujourd’hui' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Modifier' })).toBeNull();
    expect(await screen.findByRole('heading', { level: 2, name: 'Comptes' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Reconnecter' })).toBeNull();
    expect(screen.queryByRole('heading', { level: 2, name: 'À valider' })).toBeNull();
  });

  it('greets without a name and shows no figures without a session', async () => {
    await renderWithRouter({ ui: <DashboardPage /> });

    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour' })).toBeInTheDocument();
    expect(screen.getByText('Jeudi 3 décembre 2026')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nouvelle publication' })).toBeNull();
    expect(screen.queryByRole('term')).toBeNull();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });
});
