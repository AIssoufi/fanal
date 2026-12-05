import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { PostStatus } from '../../../../api/types';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { ReviewHeader } from './ReviewHeader';

describe('ReviewHeader', () => {
  it('renders without props', async () => {
    await renderWithRouter({ ui: <ReviewHeader /> });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('');
    expect(screen.getByRole('link', { name: 'Tableau de bord' })).toHaveAttribute('href', '/');
    expect(screen.queryByText('À valider')).toBeNull();
  });

  it('shows the name, the status and the line of the post, as the mockup', async () => {
    const { container } = await renderWithRouter({
      ui: (
        <ReviewHeader
          title="Nouvelles suspensions"
          status="pending_review"
          line="Soumise par Hugo Martin hier à 17 h 42 · prévue le jeudi 10 décembre à 09 h 30"
        />
      ),
      path: '/validation',
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Nouvelles suspensions' }),
    ).toBeInTheDocument();
    expect(screen.getByText('À valider')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Soumise par Hugo Martin hier à 17 h 42 · prévue le jeudi 10 décembre à 09 h 30',
      ),
    ).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([
    ['scheduled', 'Programmée'],
    ['changes_requested', 'Modifications demandées'],
  ] as const)('shows the status %s as %j', async (status, label) => {
    await renderWithRouter({ ui: <ReviewHeader status={status} /> });

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('shows no pill for a status without one', async () => {
    const { container } = await renderWithRouter({
      ui: <ReviewHeader status={'publishing' as PostStatus} />,
    });

    expect(container.querySelectorAll('header > div > *')).toHaveLength(1);
  });

  it('leads back to the dashboard', async () => {
    const { router } = await renderWithRouter({ ui: <ReviewHeader />, path: '/validation' });

    await userEvent.click(screen.getByRole('link', { name: 'Tableau de bord' }));

    expect(router.state.location.pathname).toBe('/');
  });
});
