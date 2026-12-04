import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { DEMO_SESSION_SUMMARY } from '../../../../test/session';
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

  it('leaves the sign-out button out without a way to sign out', async () => {
    await renderWithRouter({ ui: <WorkspaceCard session={DEMO_SESSION_SUMMARY} /> });

    expect(screen.queryByRole('button', { name: 'Se déconnecter' })).toBeNull();
  });

  it('signs out from the icon button next to the profile', async () => {
    const user = userEvent.setup();
    const onLogOut = vi.fn();
    await renderWithRouter({
      ui: <WorkspaceCard session={DEMO_SESSION_SUMMARY} onLogOut={onLogOut} />,
    });

    const button = screen.getByRole('button', { name: 'Se déconnecter' });
    await user.click(button);

    expect(button).toBeEnabled();
    expect(onLogOut).toHaveBeenCalledTimes(1);
  });

  it('disables the sign-out button while a sign-out is on its way', async () => {
    await renderWithRouter({
      ui: <WorkspaceCard session={DEMO_SESSION_SUMMARY} onLogOut={vi.fn()} isLoggingOut />,
    });

    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeDisabled();
  });

  it('leaves the sign-out button out without a user', async () => {
    await renderWithRouter({
      ui: <WorkspaceCard session={{ workspaceName: 'Maison Lumen' }} onLogOut={vi.fn()} />,
    });

    expect(screen.queryByRole('button', { name: 'Se déconnecter' })).toBeNull();
  });

  it('has no axe violation with the sign-out button', async () => {
    const { container } = await renderWithRouter({
      ui: <WorkspaceCard session={DEMO_SESSION_SUMMARY} onLogOut={vi.fn()} />,
    });

    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the profile alone without a workspace', async () => {
    await renderWithRouter({ ui: <WorkspaceCard session={{ userName: 'Camille Roux' }} /> });

    expect(screen.getByRole('link', { name: 'Camille Roux, Mon profil' })).toBeInTheDocument();
    expect(screen.queryByText('ML')).toBeNull();
  });
});
