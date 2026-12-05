import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Network } from '../../../../api/types';
import { buildMockStats } from '../../../../mocks/stats/utils';
import { findAxeViolations } from '../../../../test/axe';
import { NetworkList } from './NetworkList';

/**
 * Reads the networks of the list, with plain spaces.
 *
 * @returns The text of each network.
 */
function readItems(): string[] {
  return within(screen.getByRole('list', { name: 'Par réseau' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent.replace(/\s/gu, ' '));
}

describe('NetworkList', () => {
  it('lists the networks in the order of the mockup, with their interactions and rate', async () => {
    const { container } = render(<NetworkList rows={buildMockStats('30d').networks} />);

    expect(readItems()).toEqual([
      'fFacebook693 interactions3,9 %',
      'inLinkedIn762 interactions5,2 %',
      'XX231 interactions3,1 %',
      'YTYouTube208 interactions3,3 %',
      'TTTikTok416 interactions6,6 %',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the code of a network that the app does not know, without badge', () => {
    render(
      <NetworkList
        rows={[{ network: 'mastodon' as Network, posts: 1, impressions: 10, interactions: 1 }]}
      />,
    );

    expect(readItems()).toEqual(['mastodon1 interaction10,0 %']);
  });

  it('says so without networks', () => {
    render(<NetworkList />);

    expect(screen.getByText('Aucun réseau sur la période.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });
});
