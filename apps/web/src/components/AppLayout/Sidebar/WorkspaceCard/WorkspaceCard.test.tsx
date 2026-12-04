import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DEMO_SESSION_SUMMARY } from '../../../../test/session';
import { renderWithRouter } from '../../../../test/router';
import { WorkspaceCard } from './WorkspaceCard';

describe('WorkspaceCard', () => {
  it('renders nothing without a session', async () => {
    const { container } = await renderWithRouter({ ui: <WorkspaceCard /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when neither the user nor the workspace has a name', async () => {
    const { container } = await renderWithRouter({
      ui: <WorkspaceCard session={{ userName: ' ', workspaceName: '', draftCount: 4 }} />,
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the workspace with its accounts, then the link to the profile', async () => {
    await renderWithRouter({ ui: <WorkspaceCard session={DEMO_SESSION_SUMMARY} /> });

    expect(screen.getByText('Maison Lumen')).toBeInTheDocument();
    expect(screen.getByText('ML')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('5 comptes connectés')).toBeInTheDocument();
    const profile = screen.getByRole('link', { name: 'Camille Roux, Mon profil' });
    expect(profile).toHaveAttribute('href', '/profil');
    expect(profile).toHaveTextContent('Camille Roux Mon profil');
  });

  it('shows the workspace alone, without its count when it is not one', async () => {
    await renderWithRouter({
      ui: <WorkspaceCard session={{ workspaceName: 'Maison Lumen', connectedAccountCount: 1.5 }} />,
    });

    expect(screen.getByText('Maison Lumen')).toBeInTheDocument();
    expect(screen.queryByText(/compte/)).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('shows the profile alone without a workspace', async () => {
    await renderWithRouter({ ui: <WorkspaceCard session={{ userName: 'Camille Roux' }} /> });

    expect(screen.getByRole('link', { name: 'Camille Roux, Mon profil' })).toBeInTheDocument();
    expect(screen.queryByText('ML')).toBeNull();
  });
});
