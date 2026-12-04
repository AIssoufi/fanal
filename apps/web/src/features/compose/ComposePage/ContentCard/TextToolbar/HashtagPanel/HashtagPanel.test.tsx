import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { findAxeViolations } from '../../../../../../test/axe';
import { createQueryWrapper } from '../../../../../../test/query';
import { openTestSession } from '../../../../../../test/session';
import { HashtagPanel, type HashtagPanelProps } from './HashtagPanel';

/**
 * Signs in, then renders the panel on the hashtags of the mocks.
 *
 * @param props Props of the panel.
 * @returns The result of the render.
 */
function renderPanel(props: HashtagPanelProps = {}) {
  openTestSession();
  return render(<HashtagPanel {...props} />, { wrapper: createQueryWrapper() });
}

describe('HashtagPanel', () => {
  it('lists the six hashtags of the team with their uses, without props', async () => {
    const { container } = renderPanel();

    expect(screen.getByRole('group', { name: 'Hashtags' })).toHaveTextContent(
      'Hashtags déjà utilisés par l’équipe',
    );
    expect(await screen.findByRole('button', { name: '#artisanat · 24' })).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      '#artisanat · 24',
      '#luminaire · 19',
      '#faitmain · 15',
      '#verresouffle · 11',
      '#maisonlumen · 9',
      '#decoration · 6',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('inserts the hashtag chosen, with its mark', async () => {
    const onInsert = vi.fn();
    renderPanel({ onInsert });

    await userEvent.click(await screen.findByRole('button', { name: '#luminaire · 19' }));

    expect(onInsert).toHaveBeenCalledWith('#luminaire');
  });

  it('closes on Escape', async () => {
    const onClose = vi.fn();
    renderPanel({ onClose });

    await userEvent.click(await screen.findByRole('button', { name: '#faitmain · 15' }));
    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('tells when the team has used no hashtag yet', async () => {
    server.use(http.get(apiUrl('/hashtags'), () => HttpResponse.json({ items: [] })));

    renderPanel();

    expect(
      await screen.findByText(
        'Aucun hashtag pour l’instant : ceux de vos publications apparaîtront ici.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('reads the hashtags again after a failure', async () => {
    server.use(http.get(apiUrl('/hashtags'), () => HttpResponse.json({}, { status: 503 })));
    renderPanel();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger les hashtags.',
    );
    server.resetHandlers();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('button', { name: '#artisanat · 24' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
