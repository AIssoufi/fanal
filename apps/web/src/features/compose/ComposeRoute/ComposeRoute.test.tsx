import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { mockAuthState } from '../../../mocks/auth/state';
import { MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { renderApp } from '../../../test/router';
import {
  openTestSession,
  openViewerTestSession,
  signInWithMocks,
  TEST_VIEWER_NAME,
} from '../../../test/session';

/** First post of the mocks, which a viewer may read but not change. */
const FIRST_POST = MOCK_POST_SEEDS[0];

/** Title of the access denied screen. */
const DENIED_TITLE = 'Vous avez un accès en lecture';

/**
 * Finds « Publications » in the sidebar, which the tab bar repeats as « Navigation principale ».
 *
 * @returns The link of the sidebar.
 */
function sidebarPublicationsLink(): HTMLElement {
  const [sidebar] = screen.getAllByRole('navigation', { name: 'Navigation principale' });
  if (!sidebar) {
    throw new Error('The sidebar is missing.');
  }
  return within(sidebar).getByRole('link', { name: 'Publications' });
}

/**
 * Finds a button of the header of the editor, such as « Enregistrer le brouillon ».
 *
 * @param name Name of the button.
 * @returns The button.
 */
function headerButton(name: string): HTMLElement {
  const header = screen.getByRole('heading', { level: 1 }).closest('header');
  if (!(header instanceof HTMLElement)) {
    throw new Error('The header of the page is missing.');
  }
  return within(header).getByRole('button', { name });
}

describe('ComposeRoute', () => {
  it('shows the access denied screen to a viewer who creates a post, in the app', async () => {
    await openViewerTestSession();

    await renderApp({ path: '/publier' });

    expect(await screen.findByRole('heading', { level: 1, name: DENIED_TITLE })).toBeVisible();
    expect(sidebarPublicationsLink()).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('textbox', { name: 'Contenu' })).toBeNull();
  });

  it('opens the editor once a viewer whom an admin promoted asks for the access', async () => {
    const user = userEvent.setup();
    await openViewerTestSession();
    await renderApp({ path: '/publier' });
    const viewer = mockAuthState.accounts.find(({ name }) => name === TEST_VIEWER_NAME);
    if (viewer) {
      viewer.workspace = { ...viewer.workspace, role: 'editor' };
    }

    await user.click(await screen.findByRole('button', { name: 'Demander l’accès rédacteur' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nouvelle publication' }),
    ).toBeVisible();
    expect(screen.queryByRole('heading', { name: DENIED_TITLE })).toBeNull();
  });

  it('lets a viewer read a saved post in the editor, without the access denied screen', async () => {
    await openViewerTestSession();

    await renderApp({ path: `/publier/${FIRST_POST?.id ?? ''}` });

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Contenu' })).toHaveValue(FIRST_POST?.body);
    });
    expect(screen.getByRole('textbox', { name: 'Contenu' })).toHaveAttribute('readonly');
    expect(screen.queryByRole('heading', { name: DENIED_TITLE })).toBeNull();
  });

  it('shows the access denied screen once the API refuses the role that an admin lowered', async () => {
    const user = userEvent.setup();
    await signInWithMocks();
    await renderApp({ path: '/publier' });
    await screen.findAllByRole('button', { pressed: false });
    const [account] = mockAuthState.accounts;
    if (account) {
      account.workspace = { ...account.workspace, role: 'viewer' };
    }

    await user.click(screen.getByRole('button', { name: /Facebook ·/u }));
    await user.type(screen.getByRole('textbox', { name: 'Contenu' }), 'À relire demain');
    await user.click(
      within(screen.getByRole('group', { name: 'Programmation' })).getByRole('button', {
        name: 'Brouillon',
      }),
    );
    await user.click(headerButton('Enregistrer le brouillon'));

    expect(await screen.findByRole('heading', { level: 1, name: DENIED_TITLE })).toBeVisible();
    expect(screen.queryByRole('textbox', { name: 'Contenu' })).toBeNull();
  });

  it('opens the editor for an admin', async () => {
    openTestSession();

    await renderApp({ path: '/publier' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nouvelle publication' }),
    ).toBeVisible();
    expect(screen.queryByRole('heading', { name: DENIED_TITLE })).toBeNull();
  });
});
