import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { problemResponse } from '../../../mocks/auth/responses';
import { MOCK_POST_PROBLEMS, MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { mockPostsState } from '../../../mocks/posts/state';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { buildSessionResponse, openTestSession } from '../../../test/session';
import { composeDraftStore } from '../store/composeDraftStore';

/** Longest wait of a test for the autosave: its quiet second, and the answer of the mocks. */
const AUTOSAVE_WAIT_MS = 3000;

/** The draft "Bonne année 2027" of the mocks, on Facebook, LinkedIn, TikTok and X. */
const NEW_YEAR = MOCK_POST_SEEDS[3];

/** The scheduled post "Ouverture du week-end" of the mocks. */
const SCHEDULED = MOCK_POST_SEEDS[4];

/**
 * Gives the text area of the post.
 *
 * @returns The "Contenu" text box.
 */
function contentBox(): HTMLElement {
  return screen.getByRole('textbox', { name: 'Contenu' });
}

/**
 * Gives the chip of an account by its network.
 *
 * @param network Name of the network, such as "LinkedIn".
 * @returns The chip.
 */
function chipOf(network: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`${network} ·`, 'u') });
}

/**
 * Gives the link of the drafts of the sidebar, which counts them: the first of the navigations,
 * before the rail of the tablet and the tab bar of the phone.
 *
 * @returns The link of the sidebar.
 */
function sidebarDraftsLink(): HTMLElement {
  const [sidebar] = screen.getAllByRole('navigation', { name: 'Navigation principale' });
  if (!sidebar) {
    throw new Error('The sidebar is missing.');
  }
  return within(sidebar).getByRole('link', { name: /^Brouillons/u });
}

describe('ComposePage', () => {
  it('opens a new post on the accounts of the workspace', async () => {
    openTestSession();

    await renderApp({ path: '/publier' });

    expect(document.title).toBe('Fanal, nouvelle publication');
    const main = screen.getByRole('main');
    expect(within(main).getByText('Publications / Nouvelle publication')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Nouvelle publication' })).toBeVisible();
    expect(await screen.findAllByRole('button', { pressed: false })).toHaveLength(5);
    expect(screen.getByText('Aucun compte sélectionné')).toBeInTheDocument();
    expect(contentBox()).toHaveValue('');
    expect(
      screen.getByText('Sélectionnez au moins un compte pour voir l’aperçu.'),
    ).toBeInTheDocument();
    expect(screen.getByText('CONSEIL')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enregistrer le brouillon' })).toBeEnabled();
    expect(await findAxeViolations(main)).toEqual([]);
  });

  it('counts and previews the text, then saves the draft and takes its address', async () => {
    const user = userEvent.setup();
    openTestSession();
    const { history } = await renderApp({ path: '/publier' });
    await screen.findAllByRole('button', { pressed: false });

    await user.click(chipOf('LinkedIn'));
    await user.click(chipOf('X'));
    await user.type(contentBox(), 'Nos suspensions arrivent jeudi.');

    expect(screen.getByText('2 comptes sélectionnés')).toBeInTheDocument();
    expect(screen.getByText('LinkedIn', { selector: 'strong' }).parentElement).toHaveTextContent(
      '31 / 3 000',
    );
    const preview = screen.getByRole('article');
    expect(within(preview).getByText('Page entreprise · brouillon')).toBeInTheDocument();
    expect(within(preview).getByText('Nos suspensions arrivent jeudi.')).toBeInTheDocument();
    await waitFor(
      () => {
        expect(history.location.pathname).toMatch(/^\/publier\/[\w-]+$/u);
      },
      { timeout: AUTOSAVE_WAIT_MS },
    );
    const postId = history.location.pathname.split('/').at(-1) ?? '';
    expect(mockPostsState.savedPosts.get(postId)).toMatchObject({
      body: 'Nos suspensions arrivent jeudi.',
      networks: ['linkedin', 'x'],
      status: 'draft',
    });
    expect(contentBox()).toHaveValue('Nos suspensions arrivent jeudi.');
    await waitFor(() => {
      expect(sidebarDraftsLink()).toHaveTextContent('5');
    });
  });

  it('resumes a saved draft with its text and its accounts', async () => {
    openTestSession();

    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });

    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    expect(screen.getByText('4 comptes sélectionnés')).toBeInTheDocument();
    expect(chipOf('YouTube')).toHaveAttribute('aria-pressed', 'false');
    expect(chipOf('TikTok')).toHaveAttribute('aria-pressed', 'true');
    const previewTabs = within(screen.getByRole('complementary')).getAllByRole('button');
    expect(previewTabs.map((tab) => tab.textContent)).toEqual([
      'Facebook',
      'LinkedIn',
      'TikTok',
      'X',
    ]);
  });

  it('saves the draft at once and opens the drafts', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    await screen.findAllByRole('button', { pressed: false });
    await user.click(chipOf('Facebook'));
    await user.type(contentBox(), 'À relire demain');

    await user.click(screen.getByRole('button', { name: 'Enregistrer le brouillon' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Brouillons' })).toBeVisible();
    expect(await screen.findByText('Brouillon enregistré')).toBeInTheDocument();
    expect(await screen.findByText('5 brouillons')).toBeInTheDocument();
    expect(composeDraftStore.getState().draft).toBeNull();
    expect([...mockPostsState.savedPosts.values()].map(({ body }) => body)).toEqual([
      'À relire demain',
    ]);
  });

  it('keeps the unsaved text through a change of screen', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    await screen.findAllByRole('button', { pressed: false });
    await user.type(contentBox(), 'Pas encore parti');

    await user.click(sidebarDraftsLink());
    await screen.findByRole('heading', { level: 1, name: 'Brouillons' });
    await user.click(
      within(screen.getByRole('main')).getByRole('link', { name: 'Nouvelle publication' }),
    );

    await screen.findByRole('heading', { level: 1, name: 'Nouvelle publication' });
    expect(contentBox()).toHaveValue('Pas encore parti');
  });

  it('shows the not found page for a post that does not exist', async () => {
    openTestSession();

    await renderApp({ path: '/publier/inconnu' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Cette page n’existe pas' }),
    ).toBeVisible();
  });

  it('shows the not found page for an id that is no post id', async () => {
    server.use(
      http.get(apiUrl('/posts/{post_id}'), () =>
        problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest }),
      ),
    );
    openTestSession();

    await renderApp({ path: '/publier/7f3a' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Cette page n’existe pas' }),
    ).toBeVisible();
  });

  it('lets a viewer read a draft without changing it', async () => {
    openTestSession();
    sessionStore.getState().openSession({
      response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role: 'viewer' } }),
    });

    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });

    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    expect(contentBox()).toHaveAttribute('readonly');
    expect(chipOf('TikTok')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Enregistrer le brouillon' })).toBeNull();
  });

  it('lets nobody change a post that left the drafts', async () => {
    openTestSession();

    await renderApp({ path: `/publier/${SCHEDULED?.id ?? ''}` });

    await waitFor(() => {
      expect(contentBox()).toHaveValue(SCHEDULED?.body);
    });
    expect(contentBox()).toHaveAttribute('readonly');
    expect(screen.queryByRole('button', { name: 'Enregistrer le brouillon' })).toBeNull();
  });
});
