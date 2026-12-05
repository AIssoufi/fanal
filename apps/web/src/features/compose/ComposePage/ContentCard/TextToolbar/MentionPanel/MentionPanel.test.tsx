import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { findAxeViolations } from '../../../../../../test/axe';
import { createQueryWrapper } from '../../../../../../test/query';
import { openTestSession } from '../../../../../../test/session';
import { MentionPanel, type MentionPanelProps } from './MentionPanel';

/** Names of the buttons of the four accounts of the Main mockup, in its order. */
const MOCKUP_ACCOUNTS = [
  'Atelier des Verriers @atelierverriers · X',
  'Ville de Lyon @villedelyon · X',
  'Salon Maison & Objet @maisonobjet · LinkedIn',
  'Paul Garnier @paulgarnier · LinkedIn',
];

/**
 * Signs in, then renders the panel on the accounts of the mocks.
 *
 * @param props Props of the panel.
 * @returns The result of the render.
 */
function renderPanel(props: MentionPanelProps = {}) {
  openTestSession();
  return render(<MentionPanel {...props} />, { wrapper: createQueryWrapper() });
}

/**
 * Reads the names of the buttons of the accounts shown.
 *
 * @returns The names, in their order.
 */
function shownAccounts(): string[] {
  return screen
    .queryAllByRole('listitem')
    .map((item) => item.querySelector('button')?.textContent ?? '');
}

describe('MentionPanel', () => {
  it('lists the accounts of the Main mockup, the search focused, without props', async () => {
    const { container } = renderPanel();

    expect(screen.getByRole('group', { name: 'Mentionner un compte' })).toBeInTheDocument();
    const search = screen.getByRole('searchbox', { name: 'Rechercher un compte à mentionner' });
    expect(search).toHaveFocus();
    expect(search).toHaveAttribute('placeholder', 'Nom ou @pseudo');
    expect(search).toHaveAttribute('maxlength', '100');
    for (const name of MOCKUP_ACCOUNTS) {
      expect(await screen.findByRole('button', { name })).toBeInTheDocument();
    }
    expect(screen.getAllByRole('listitem')).toHaveLength(MOCKUP_ACCOUNTS.length);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the initials of each account beside its name', async () => {
    renderPanel();

    const account = await screen.findByRole('button', { name: MOCKUP_ACCOUNTS[0] });

    expect(account).toHaveTextContent(/^AD/u);
  });

  it('searches by name or by handle, whatever the case', async () => {
    renderPanel();
    const search = screen.getByRole('searchbox', { name: 'Rechercher un compte à mentionner' });
    await screen.findByRole('button', { name: MOCKUP_ACCOUNTS[0] });

    await userEvent.type(search, 'GARNIER');
    expect(await screen.findByRole('button', { name: MOCKUP_ACCOUNTS[3] })).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(screen.getAllByRole('listitem')).toHaveLength(1);
    });

    await userEvent.clear(search);
    await userEvent.type(search, '@ville');
    await vi.waitFor(() => {
      expect(shownAccounts()).toEqual(['VDVille de Lyon @villedelyon · X']);
    });
  });

  it('inserts the handle of the account chosen', async () => {
    const onInsert = vi.fn();
    renderPanel({ onInsert });

    await userEvent.click(await screen.findByRole('button', { name: MOCKUP_ACCOUNTS[2] }));

    expect(onInsert).toHaveBeenCalledWith('@maisonobjet');
  });

  it('tells when no account answers the search', async () => {
    renderPanel();
    await screen.findByRole('button', { name: MOCKUP_ACCOUNTS[0] });

    await userEvent.type(screen.getByRole('searchbox'), 'Inconnu');

    expect(await screen.findByText('Aucun compte trouvé.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('searches without the outer blanks of the search', async () => {
    const searches: (string | null)[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes('/mentions')) {
        searches.push(new URL(request.url).searchParams.get('q'));
      }
    });
    renderPanel();

    await userEvent.type(screen.getByRole('searchbox'), '  ');

    await vi.waitFor(() => {
      expect(searches).toEqual(['']);
    });
    expect(screen.getAllByRole('listitem')).toHaveLength(MOCKUP_ACCOUNTS.length);
    server.events.removeAllListeners('request:start');
  });

  it('closes on Escape', async () => {
    const onClose = vi.fn();
    renderPanel({ onClose });

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('reads the accounts again after a failure', async () => {
    server.use(http.get(apiUrl('/mentions'), () => HttpResponse.json({}, { status: 503 })));
    renderPanel();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger les comptes à mentionner.',
    );
    server.resetHandlers();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('button', { name: MOCKUP_ACCOUNTS[0] })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
