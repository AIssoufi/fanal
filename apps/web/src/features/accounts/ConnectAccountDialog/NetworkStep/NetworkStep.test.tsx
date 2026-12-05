import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { NetworkStep } from './NetworkStep';

describe('NetworkStep', () => {
  it('lists the networks of the mockup, the one picked pressed', async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <NetworkStep workspaceName="Maison Lumen" network="tiktok" onSelect={onSelect} />,
    );

    expect(
      screen.getByText('Choisissez le réseau du compte à ajouter à l’espace Maison Lumen.'),
    ).toBeInTheDocument();
    const options = screen.getAllByRole('button');
    expect(options.map((option) => option.textContent)).toEqual([
      'fFacebook Page',
      'inLinkedIn Page entreprise ou profil',
      'YTYouTube Chaîne',
      'TTTikTok Compte professionnel',
      'XX Compte',
    ]);
    expect(options.map((option) => option.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'false',
      'true',
      'false',
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'Facebook Page' }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('facebook');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('presses nothing and names the workspace in general without props', () => {
    render(<NetworkStep />);

    expect(
      screen.getByText('Choisissez le réseau du compte à ajouter à l’espace de travail.'),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(5);
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
  });
});
