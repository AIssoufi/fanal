import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Network } from '../../../../api/types';
import { buildMockStats } from '../../../../mocks/stats/utils';
import { findAxeViolations } from '../../../../test/axe';
import { NetworkTable } from './NetworkTable';

/**
 * Reads the cells of the table, row by row, with plain spaces.
 *
 * @returns The texts of each row, head included.
 */
function readRows(): string[][] {
  return screen
    .getAllByRole('row')
    .map((row) =>
      Array.from(row.querySelectorAll('th, td')).map((cell) =>
        cell.textContent.replace(/\s/gu, ' '),
      ),
    );
}

describe('NetworkTable', () => {
  it('lists the networks in the order of the mockup, with their rate', async () => {
    const { container } = render(<NetworkTable rows={buildMockStats('30d').networks} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Par réseau' })).toBeInTheDocument();
    expect(readRows()).toEqual([
      ['Réseau', 'Publications', 'Impressions', 'Interactions', 'Taux d’interaction'],
      ['fFacebook', '12', '17 816', '693', '3,9 %'],
      ['inLinkedIn', '9', '14 672', '762', '5,2 %'],
      ['XX', '10', '7 336', '231', '3,1 %'],
      ['YTYouTube', '2', '6 288', '208', '3,3 %'],
      ['TTTikTok', '5', '6 288', '416', '6,6 %'],
    ]);
    expect(screen.getByRole('rowheader', { name: 'LinkedIn' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the code of a network that the app does not know, without badge', () => {
    render(
      <NetworkTable
        rows={[{ network: 'mastodon' as Network, posts: 1, impressions: 0, interactions: 0 }]}
      />,
    );

    expect(readRows()[1]).toEqual(['mastodon', '1', '0', '0', '0 %']);
  });

  it('says so without networks', () => {
    render(<NetworkTable />);

    expect(screen.getByText('Aucun réseau sur la période.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
