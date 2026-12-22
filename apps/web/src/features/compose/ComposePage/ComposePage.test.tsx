import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { connectAccount } from '../../../api/accounts';
import { sessionStore } from '../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { problemResponse } from '../../../mocks/auth/responses';
import { MOCK_MEDIA_SEEDS } from '../../../mocks/media/constants';
import { mockMediaState } from '../../../mocks/media/state';
import { MOCK_POST_PROBLEMS, MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { mockPostsState } from '../../../mocks/posts/state';
import { mockReviewsState } from '../../../mocks/reviews/state';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { PHONE_MEDIA, TABLET_ONLY_MEDIA } from '../../../styles/media';
import { findAxeViolations } from '../../../test/axe';
import { type MatchMediaMock, mockMatchMedia } from '../../../test/media';
import { renderApp } from '../../../test/router';
import {
  buildSessionResponse,
  openEditorTestSession,
  openGoogleSignUpTestSession,
  openReviewedEditorTestSession,
  openSignUpTestSession,
  openTestSession,
  TEST_SIGN_UP,
} from '../../../test/session';
import { composeDraftStore } from '../store/composeDraftStore';

/** Longest wait of a test for the autosave: its quiet second, and the answer of the mocks. */
const AUTOSAVE_WAIT_MS = 3000;

/** Path of a read of one post, `GET /posts/{post_id}`, apart from its history. */
const POST_READ_PATH = /\/posts\/[\w-]+$/u;

/** Status of the answers that refuse a value, such as the 422 `unknown_account` of an account. */
const UNPROCESSABLE_STATUS = 422;

/** The draft "Fil : 5 étapes du verre soufflé" of the mocks, a thread of three messages on X. */
const THREAD_POST = MOCK_POST_SEEDS[0];

/** The draft "Bonne année 2027" of the mocks, on Facebook, LinkedIn, TikTok and X. */
const NEW_YEAR = MOCK_POST_SEEDS[3];

/** The scheduled post "Ouverture du week-end" of the mocks. */
const SCHEDULED = MOCK_POST_SEEDS[4];

const FAILED_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'failed')?.id ?? '';

const FAILED_TITLE = 'La publication n’est pas partie sur X';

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

/**
 * Gives the primary button of the page, in its header, apart from the option of the same name of
 * "Programmation".
 *
 * @param name Label of the button, such as "Programmer".
 * @returns The button.
 */
function primaryButton(name: string): HTMLElement {
  const header = screen.getByRole('heading', { level: 1 }).closest('header');
  if (!(header instanceof HTMLElement)) {
    throw new Error('The header of the page is missing.');
  }
  return within(header).getByRole('button', { name });
}

/**
 * Gives an option of "Programmation".
 *
 * @param name Label of the option, such as "Brouillon".
 * @returns The toggle button of the option.
 */
function modeButton(name: string): HTMLElement {
  return within(screen.getByRole('group', { name: 'Programmation' })).getByRole('button', { name });
}

/**
 * Gives the chips of "Publier sur", once the accounts of the workspace are loaded.
 *
 * @returns The chips, in the order of the page.
 */
function findAccountChips(): Promise<HTMLElement[]> {
  return within(screen.getByRole('group', { name: 'Publier sur' })).findAllByRole('button');
}

describe('ComposePage', () => {
  it('opens a new post on the accounts of the workspace', async () => {
    openTestSession();

    await renderApp({ path: '/publier' });

    expect(document.title).toBe('Fanal, nouvelle publication');
    const main = screen.getByRole('main');
    expect(within(main).getByText('Publications / Nouvelle publication')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Nouvelle publication' })).toBeVisible();
    expect(await findAccountChips()).toHaveLength(5);
    expect(screen.getByText('Aucun compte sélectionné')).toBeInTheDocument();
    expect(contentBox()).toHaveValue('');
    expect(
      screen.getByText('Sélectionnez au moins un compte pour voir l’aperçu.'),
    ).toBeInTheDocument();
    expect(screen.getByText('CONSEIL')).toBeInTheDocument();
    expect(modeButton('Programmer')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Heure')).toHaveValue('09:00');
    expect(screen.getByLabelText('Fuseau horaire')).toHaveValue('Europe/Paris (UTC+1)');
    expect(primaryButton('Programmer')).toBeEnabled();
    expect(await findAxeViolations(main)).toEqual([]);
  });

  it('counts and previews the text of the Facebook page with its signature', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();
    const signature = 'Maison Lumen, atelier de luminaires · #maisonlumen';

    await user.click(chipOf('Facebook'));
    await user.type(contentBox(), 'Live jeudi.');

    const count = 'Live jeudi.'.length + 2 + Array.from(signature).length;
    expect(screen.getByText('Facebook', { selector: 'strong' }).parentElement).toHaveTextContent(
      `${String(count)} / 63 206`,
    );
    const preview = screen.getByRole('article');
    const text = within(preview).getByText((content) => content.startsWith('Live jeudi.'));
    expect(text.textContent).toBe(`Live jeudi.\n\n${signature}`);
    expect(contentBox()).toHaveValue('Live jeudi.');
  });

  it('tells the usual slots of the Facebook page once it is chosen', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(chipOf('LinkedIn'));
    expect(screen.queryByText(/Créneaux habituels/u)).toBeNull();

    await user.click(chipOf('Facebook'));

    expect(screen.getByText('Créneaux habituels : 09 h 30, 12 h 00, 18 h 00')).toBeVisible();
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
    expect(within(preview).getByText('Page entreprise · programmé')).toBeInTheDocument();
    expect(within(preview).getByText('Nos suspensions arrivent jeudi.')).toBeInTheDocument();
    await waitFor(
      () => {
        expect(history.location.pathname).toMatch(/^\/publier\/[\w-]+$/u);
      },
      { timeout: AUTOSAVE_WAIT_MS },
    );
    await waitFor(() => {
      expect(document.title).toBe('Fanal, modifier le brouillon');
    });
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

  it('keeps the editor on screen, focus included, as the new draft takes its address', async () => {
    const user = userEvent.setup();
    openTestSession();
    const { history } = await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(chipOf('LinkedIn'));
    await user.type(contentBox(), 'Atelier ouvert samedi.');
    const box = contentBox();

    await waitFor(
      () => {
        expect(history.location.pathname).toMatch(/^\/publier\/[\w-]+$/u);
      },
      { timeout: AUTOSAVE_WAIT_MS },
    );

    await waitFor(() => {
      expect(document.title).toBe('Fanal, modifier le brouillon');
    });
    expect(contentBox()).toBe(box);
    expect(box).toHaveFocus();
    expect(box).toHaveValue('Atelier ouvert samedi.');
  });

  it('keeps the draft of a workspace created by a sign-up with Google, read back after its autosave', async () => {
    const user = userEvent.setup();
    const readStatuses: number[] = [];
    server.events.on('response:mocked', ({ request, response }) => {
      const isPostRead =
        request.method === 'GET' && POST_READ_PATH.test(new URL(request.url).pathname);
      if (isPostRead) {
        readStatuses.push(response.status);
      }
    });
    await openGoogleSignUpTestSession();
    const { history } = await renderApp({ path: '/publier' });

    await user.type(contentBox(), 'Premier texte de l’atelier.');

    await waitFor(
      () => {
        expect(history.location.pathname).toMatch(/^\/publier\/[\w-]+$/u);
      },
      { timeout: AUTOSAVE_WAIT_MS },
    );
    await waitFor(() => {
      expect(readStatuses).toContain(200);
    });
    server.events.removeAllListeners();
    expect(readStatuses).not.toContain(404);
    expect(document.title).toBe('Fanal, modifier le brouillon');
    expect(screen.queryByRole('heading', { name: 'Cette page n’existe pas' })).toBeNull();
    expect(contentBox()).toHaveValue('Premier texte de l’atelier.');
    const postId = history.location.pathname.split('/').at(-1) ?? '';
    expect(mockPostsState.savedPosts.get(postId)).toMatchObject({
      workspaceId: sessionStore.getState().session?.workspace.id,
      author: { name: 'Jade Morel' },
      body: 'Premier texte de l’atelier.',
    });
  });

  it('schedules a post on the account that a workspace created by a sign-up connected', async () => {
    const user = userEvent.setup();
    const answeredStatuses: number[] = [];
    server.events.on('response:mocked', ({ response }) => {
      answeredStatuses.push(response.status);
    });
    const { workspace } = await openSignUpTestSession();
    await connectAccount('facebook');
    await renderApp({ path: '/publier' });

    expect(await findAccountChips()).toHaveLength(1);
    await user.click(chipOf('Facebook'));
    await user.type(contentBox(), 'L’atelier ouvre ses portes samedi.');
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2030-12-10' } });
    fireEvent.change(screen.getByLabelText('Heure'), { target: { value: '09:30' } });
    await user.click(primaryButton('Programmer'));

    const dialog = await screen.findByRole('dialog', { name: 'Publication programmée' });
    server.events.removeAllListeners();
    expect(within(dialog).getByText('L’atelier ouvre ses portes samedi.')).toBeInTheDocument();
    expect(answeredStatuses).not.toContain(UNPROCESSABLE_STATUS);
    expect([...mockPostsState.savedPosts.values()]).toMatchObject([
      {
        workspaceId: workspace.id,
        author: { name: TEST_SIGN_UP.name },
        body: 'L’atelier ouvre ses portes samedi.',
        networks: ['facebook'],
        status: 'scheduled',
      },
    ]);
  });

  it('resumes a saved draft with its text and its accounts', async () => {
    openTestSession();

    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });

    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Modifier le brouillon' })).toBeVisible();
    expect(screen.getByText('Publications / Modifier le brouillon')).toBeInTheDocument();
    expect(document.title).toBe('Fanal, modifier le brouillon');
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
    await user.click(modeButton('Brouillon'));

    await user.click(primaryButton('Enregistrer le brouillon'));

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

  it('titles the tab after the page, from a draft to a new post', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await screen.findByRole('heading', { level: 1, name: 'Modifier le brouillon' });
    expect(document.title).toBe('Fanal, modifier le brouillon');

    const [composeLink] = screen.getAllByRole('link', { name: 'Nouvelle publication' });
    if (!composeLink) {
      throw new Error('The link «\u00a0Nouvelle publication\u00a0» is missing.');
    }
    await user.click(composeLink);

    await screen.findByRole('heading', { level: 1, name: 'Nouvelle publication' });
    expect(document.title).toBe('Fanal, nouvelle publication');
  });

  it('shows the not found page for a post that does not exist', async () => {
    openTestSession();

    await renderApp({ path: '/publier/inconnu' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Cette page n’existe pas' }),
    ).toBeVisible();
    expect(document.title).toBe('Fanal, page introuvable');
  });

  it('leaves the tab to the not found page, from a draft to a post that does not exist', async () => {
    openTestSession();
    const { history } = await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await screen.findByRole('heading', { level: 1, name: 'Modifier le brouillon' });

    act(() => {
      history.push('/publier/inconnu');
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Cette page n’existe pas' }),
    ).toBeVisible();
    expect(document.title).toBe('Fanal, page introuvable');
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
    expect(screen.getByRole('heading', { level: 1, name: 'Publication' })).toBeVisible();
    expect(contentBox()).toHaveAttribute('readonly');
    expect(chipOf('TikTok')).toBeDisabled();
    expect(document.title).toBe('Fanal, publication');
    expect(modeButton('Programmer')).toBeDisabled();
    expect(screen.getByLabelText('Date')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Enregistrer le brouillon' })).toBeNull();
    expect(screen.queryAllByRole('button', { name: 'Programmer' })).toHaveLength(1);
  });

  it('lets nobody change a post that left the drafts', async () => {
    openTestSession();

    await renderApp({ path: `/publier/${SCHEDULED?.id ?? ''}` });

    await waitFor(() => {
      expect(contentBox()).toHaveValue(SCHEDULED?.body);
    });
    expect(contentBox()).toHaveAttribute('readonly');
    expect(screen.getByRole('heading', { level: 1, name: 'Publication' })).toBeVisible();
    expect(screen.getByText('Publications / Publication')).toBeInTheDocument();
    expect(document.title).toBe('Fanal, publication');
    expect(screen.queryByRole('button', { name: 'Enregistrer le brouillon' })).toBeNull();
  });

  it('opens the failure screen over a failed post, then goes to the dashboard', async () => {
    const user = userEvent.setup();
    openTestSession();
    const { history } = await renderApp({ path: `/publier/${FAILED_ID}` });

    const dialog = await screen.findByRole('dialog', { name: FAILED_TITLE });
    expect(within(dialog).getByText('Échec sur 1 réseau')).toBeInTheDocument();
    expect(contentBox()).toHaveAttribute('readonly');
    expect(await findAxeViolations(dialog)).toEqual([]);

    await user.click(within(dialog).getByRole('button', { name: 'Fermer' }));

    await waitFor(() => {
      expect(history.location.pathname).toBe('/');
    });
  });

  it('takes a failed post back to the drafts, to change it in the editor', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: `/publier/${FAILED_ID}` });
    const dialog = await screen.findByRole('dialog', { name: FAILED_TITLE });

    await user.click(within(dialog).getByRole('button', { name: 'Modifier pour X' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    await waitFor(() => {
      expect(contentBox()).not.toHaveAttribute('readonly');
    });
    expect(mockPostsState.savedPosts.get(FAILED_ID)?.status).toBe('draft');
    expect(primaryButton('Programmer')).toBeEnabled();
  });

  it('keeps the failure screen open once the post is sent again, until the dashboard', async () => {
    const user = userEvent.setup();
    openTestSession();
    const { history } = await renderApp({ path: `/publier/${FAILED_ID}` });
    const dialog = await screen.findByRole('dialog', { name: FAILED_TITLE });

    await user.click(within(dialog).getByRole('button', { name: 'Réessayer tel quel' }));

    const online = await screen.findByRole('dialog', { name: 'Tout est en ligne' });
    expect(within(online).getByText('Publiée partout')).toBeInTheDocument();
    expect(mockPostsState.savedPosts.get(FAILED_ID)?.status).toBe('published');
    await user.click(within(online).getByRole('link', { name: 'Retour au tableau de bord' }));

    await waitFor(() => {
      expect(history.location.pathname).toBe('/');
    });
  });

  it('opens no failure screen over a post that has not failed', async () => {
    openTestSession();

    await renderApp({ path: `/publier/${SCHEDULED?.id ?? ''}` });

    await waitFor(() => {
      expect(contentBox()).toHaveValue(SCHEDULED?.body);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the dialog of a post scheduled while the autosave writes it and gives its address', async () => {
    const savingGate: { release?: () => void } = {};
    const savingHeld = new Promise<void>((resolve) => {
      savingGate.release = resolve;
    });
    let isSavingStarted = false;
    // The first writing of the draft waits for the test, then goes on to the handler of the mocks.
    server.use(
      http.post(
        apiUrl('/posts'),
        async () => {
          isSavingStarted = true;
          await savingHeld;
        },
        { once: true },
      ),
    );
    const user = userEvent.setup();
    openTestSession();
    const { history } = await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(chipOf('LinkedIn'));
    await user.type(contentBox(), 'Atelier ouvert samedi.');
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2030-12-10' } });
    fireEvent.change(screen.getByLabelText('Heure'), { target: { value: '09:30' } });
    await waitFor(
      () => {
        expect(isSavingStarted).toBe(true);
      },
      { timeout: AUTOSAVE_WAIT_MS },
    );

    await user.click(primaryButton('Programmer'));
    savingGate.release?.();

    const dialog = await screen.findByRole('dialog', { name: 'Publication programmée' });
    expect(within(dialog).getByText('Atelier ouvert samedi.')).toBeInTheDocument();
    expect([...mockPostsState.savedPosts.values()]).toMatchObject([
      { body: 'Atelier ouvert samedi.', status: 'scheduled' },
    ]);
    expect(history.location.pathname).toMatch(/^\/publier\/[\w-]+$/u);
  });

  it('schedules a post, then opens the dialog of the Scheduled mockup', async () => {
    const user = userEvent.setup();
    openTestSession();
    const { history } = await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(chipOf('LinkedIn'));
    await user.type(contentBox(), 'Nos suspensions arrivent jeudi.');
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2030-12-10' } });
    fireEvent.change(screen.getByLabelText('Heure'), { target: { value: '09:30' } });

    expect(
      within(screen.getByRole('article')).getByText('Page entreprise · 10 déc. à 09 h 30'),
    ).toBeInTheDocument();
    expect(primaryButton('Programmer')).not.toHaveAttribute('aria-describedby');
    expect(
      screen.queryByText('Un administrateur relira cette publication avant son envoi.'),
    ).toBeNull();
    await user.click(primaryButton('Programmer'));

    const dialog = await screen.findByRole('dialog', { name: 'Publication programmée' });
    expect(within(dialog).getByText('Mardi 10 décembre à 09 h 30')).toBeInTheDocument();
    expect(within(dialog).getByText('Nos suspensions arrivent jeudi.')).toBeInTheDocument();
    expect([...mockPostsState.savedPosts.values()]).toMatchObject([
      { body: 'Nos suspensions arrivent jeudi.', status: 'scheduled' },
    ]);
    expect(history.location.pathname).toBe('/publier');
    await waitFor(() => {
      expect(contentBox()).toHaveValue('');
    });

    await user.click(within(dialog).getByRole('link', { name: 'Nouvelle publication' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(history.location.pathname).toBe('/publier');
    expect(contentBox()).toHaveValue('');
    expect(contentBox()).not.toHaveAttribute('readonly');
    expect(composeDraftStore.getState().draft).toMatchObject({ postId: null, body: '' });
  });

  it('shows a saved post as it left the drafts, once scheduled', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2030-12-10' } });

    await user.click(primaryButton('Programmer'));

    expect(await screen.findByRole('dialog', { name: 'Publication programmée' })).toBeVisible();
    await waitFor(() => {
      expect(contentBox()).toHaveAttribute('readonly');
    });
    expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    expect(screen.queryAllByRole('button', { name: 'Programmer' })).toHaveLength(1);
  });

  it('submits the post of an editor whose posts go through a review, then opens "Publication soumise"', async () => {
    const user = userEvent.setup();
    await openReviewedEditorTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();

    const modes = within(screen.getByRole('group', { name: 'Programmation' }));
    expect(modes.queryByRole('button', { name: 'Publier maintenant' })).toBeNull();
    expect(modeButton('Programmer')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'Programmer' })).toBe(modeButton('Programmer'));
    expect(primaryButton('Soumettre pour validation')).toHaveAccessibleDescription(
      'Un administrateur relira cette publication avant son envoi.',
    );
    await user.click(chipOf('LinkedIn'));
    await user.type(contentBox(), 'Nos suspensions arrivent jeudi.');
    await user.click(primaryButton('Soumettre pour validation'));

    expect(await screen.findByText('Choisissez une date et une heure.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2030-12-10' } });
    fireEvent.change(screen.getByLabelText('Heure'), { target: { value: '09:30' } });
    await user.click(primaryButton('Soumettre pour validation'));

    const dialog = await screen.findByRole('dialog', { name: 'Publication soumise' });
    expect(
      within(dialog).getByText(
        'Un administrateur la relira. Une fois validée, elle partira à l’heure prévue.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Mardi 10 décembre à 09 h 30')).toBeInTheDocument();
    expect(within(dialog).getByText('À valider')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Vous recevrez un e-mail dès sa décision.'),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Annuler la programmation' })).toBeNull();
    expect(within(dialog).getByRole('link', { name: 'Voir dans le calendrier' })).toHaveAttribute(
      'href',
      '/calendrier',
    );
    expect(within(dialog).getByRole('link', { name: 'Nouvelle publication' })).toBeVisible();
    expect([...mockPostsState.savedPosts.values()]).toMatchObject([
      { body: 'Nos suspensions arrivent jeudi.', status: 'pending_review' },
    ]);
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('turns "Publier maintenant", chosen before, into "Programmer" for that editor', async () => {
    await openReviewedEditorTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();

    act(() => {
      composeDraftStore.getState().changeMode('now');
    });

    expect(modeButton('Programmer')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Date')).toBeInTheDocument();
    expect(primaryButton('Soumettre pour validation')).toBeEnabled();
  });

  it('submits the post of that editor from the full preview', async () => {
    const user = userEvent.setup();
    await openReviewedEditorTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2030-12-10' } });
    await user.click(screen.getByRole('button', { name: 'Aperçu plein écran' }));

    const preview = await screen.findByRole('dialog');
    await user.click(within(preview).getByRole('button', { name: 'Soumettre pour validation' }));

    expect(await screen.findByRole('dialog', { name: 'Publication soumise' })).toBeVisible();
    expect(mockPostsState.savedPosts.get(NEW_YEAR?.id ?? '')).toMatchObject({
      status: 'pending_review',
    });
  });

  it('asks an editor to submit a post on the Facebook page, which asks a review', async () => {
    const user = userEvent.setup();
    await openEditorTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(chipOf('LinkedIn'));
    await user.click(modeButton('Publier maintenant'));
    expect(primaryButton('Publier maintenant')).toBeEnabled();

    await user.click(chipOf('Facebook'));

    const modes = within(screen.getByRole('group', { name: 'Programmation' }));
    expect(modes.queryByRole('button', { name: 'Publier maintenant' })).toBeNull();
    expect(modeButton('Programmer')).toHaveAttribute('aria-pressed', 'true');
    await user.type(contentBox(), 'Nos suspensions arrivent jeudi.');
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2030-12-10' } });
    fireEvent.change(screen.getByLabelText('Heure'), { target: { value: '09:30' } });
    await user.click(primaryButton('Soumettre pour validation'));

    expect(await screen.findByRole('dialog', { name: 'Publication soumise' })).toBeVisible();
    expect([...mockPostsState.savedPosts.values()]).toMatchObject([
      { networks: ['facebook', 'linkedin'], status: 'pending_review' },
    ]);
  });

  it('gives an editor "Publier maintenant" back once the Facebook page is left', async () => {
    const user = userEvent.setup();
    await openEditorTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(chipOf('Facebook'));
    expect(primaryButton('Soumettre pour validation')).toBeEnabled();

    await user.click(chipOf('Facebook'));
    await user.click(chipOf('X'));

    expect(modeButton('Publier maintenant')).toBeEnabled();
    expect(primaryButton('Programmer')).toBeEnabled();
  });

  it('shows the comment of the admin on a post sent back, which stays editable', async () => {
    openTestSession();
    const seed = NEW_YEAR;
    if (!seed) {
      throw new Error('The mocks lack the draft of the test.');
    }
    mockPostsState.savedPosts.set(seed.id, { ...seed, status: 'changes_requested' });
    mockReviewsState.events.set(seed.id, [
      {
        kind: 'submitted',
        member: { id: 'hugo', name: 'Hugo Martin' },
        at: '2026-12-03T16:42:00Z',
        comment: null,
      },
      {
        kind: 'changes_requested',
        member: { id: DEMO_ACCOUNT.id, name: DEMO_ACCOUNT.name },
        at: '2026-12-04T09:00:00Z',
        comment: 'Ajoutez le prix des suspensions.',
      },
    ]);

    await renderApp({ path: `/publier/${seed.id}` });

    expect(await screen.findByText('Modifications demandées par Camille Roux')).toBeVisible();
    expect(screen.getByText('Ajoutez le prix des suspensions.').tagName).toBe('BLOCKQUOTE');
    await waitFor(() => {
      expect(contentBox()).toHaveValue(seed.body);
    });
    expect(contentBox()).not.toHaveAttribute('readonly');
  });

  it('asks an editor to submit again a post sent back, on accounts that ask none', async () => {
    await openEditorTestSession();
    const seed = MOCK_POST_SEEDS.find(({ networks }) => networks.join() === 'linkedin');
    if (!seed) {
      throw new Error('The mocks lack the draft of the test.');
    }
    mockPostsState.savedPosts.set(seed.id, { ...seed, status: 'changes_requested' });

    await renderApp({ path: `/publier/${seed.id}` });

    expect(await screen.findByRole('button', { name: 'Soumettre pour validation' })).toBeEnabled();
    const modes = within(screen.getByRole('group', { name: 'Programmation' }));
    expect(modes.queryByRole('button', { name: 'Publier maintenant' })).toBeNull();
  });

  it('shows no comment on a draft', async () => {
    openTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });

    expect(screen.queryByText(/Modifications demandées/u)).toBeNull();
  });

  it('publishes a post now, then opens the dialog of the Published mockup', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(chipOf('Facebook'));
    await user.type(contentBox(), 'Ouvert ce dimanche.');
    await user.click(modeButton('Publier maintenant'));

    expect(within(screen.getByRole('article')).getByText(/ · à l’instant$/u)).toBeInTheDocument();
    expect(screen.queryByLabelText('Date')).toBeNull();
    await user.click(primaryButton('Publier maintenant'));

    const dialog = await screen.findByRole('dialog', { name: 'Publication envoyée' });
    const [account] = within(dialog).getAllByRole('listitem');
    expect(account).toHaveTextContent(/^.*Facebook · .+En ligne$/u);
    expect(within(dialog).getByRole('link', { name: 'Voir les statistiques' })).toHaveAttribute(
      'href',
      '/statistiques',
    );
  });

  it('tells what the post lacks under the fields, and focuses the first one', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    const [firstChip] = await findAccountChips();

    await user.click(primaryButton('Programmer'));

    expect(screen.getByRole('group', { name: 'Publier sur' })).toHaveAccessibleDescription(
      'Choisissez au moins un compte.',
    );
    expect(contentBox()).toHaveAccessibleDescription('Écrivez le texte de la publication.');
    expect(contentBox()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Date')).toHaveAccessibleDescription(
      'Choisissez une date et une heure.',
    );
    expect(firstChip).toHaveFocus();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(mockPostsState.savedPosts.size).toBe(0);
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);

    await user.click(modeButton('Brouillon'));

    expect(screen.queryByText('Choisissez au moins un compte.')).toBeNull();
    expect(contentBox()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('adds media of the library to a draft, describes them, then saves them', async () => {
    const user = userEvent.setup();
    openTestSession();
    const postId = NEW_YEAR?.id ?? '';
    const [lamp, oven] = MOCK_MEDIA_SEEDS;
    await renderApp({ path: `/publier/${postId}` });
    await findAccountChips();

    await user.click(screen.getByRole('button', { name: 'Ajouter une image ou une vidéo' }));
    const dialog = screen.getByRole('dialog', { name: 'Ajouter un média' });
    await user.click(await within(dialog).findByRole('button', { name: /^Le four de l’atelier/u }));
    await user.click(within(dialog).getByRole('button', { name: /^Suspension Opaline/u }));
    await user.type(
      within(dialog).getByRole('textbox', {
        name: 'Description de l’image pour les personnes malvoyantes · Le four de l’atelier',
      }),
      'Le four de l’atelier, allumé',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter 2 médias' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    const tiles = screen.getAllByRole('img', {
      name: /^(Le four de l’atelier|Suspension Opaline)$/u,
    });
    expect(tiles.map((tile) => tile.getAttribute('aria-label'))).toEqual([
      'Le four de l’atelier',
      'Suspension Opaline',
    ]);
    expect(
      within(screen.getByRole('article')).getByRole('img', {
        name: 'Le four de l’atelier, allumé',
      }),
    ).toBeInTheDocument();
    expect(mockMediaState.altTexts.get(oven?.id ?? '')).toBe('Le four de l’atelier, allumé');
    await waitFor(
      () => {
        expect(mockPostsState.savedPosts.get(postId)?.mediaIds).toEqual([oven?.id, lamp?.id]);
      },
      { timeout: AUTOSAVE_WAIT_MS },
    );
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
  });

  it('tells an image without description under the media, and focuses the media button', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(chipOf('LinkedIn'));
    await user.type(contentBox(), 'Le four de l’atelier.');
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2030-12-10' } });

    await user.click(screen.getByRole('button', { name: 'Ajouter un média' }));
    const dialog = screen.getByRole('dialog', { name: 'Ajouter un média' });
    await user.click(await within(dialog).findByRole('button', { name: /^Le four de l’atelier/u }));
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter le média' }));
    await user.click(primaryButton('Programmer'));

    const mediaButton = screen.getByRole('button', { name: 'Ajouter une image ou une vidéo' });
    expect(mediaButton).toHaveFocus();
    expect(mediaButton).toHaveAccessibleDescription(
      'Décrivez chaque image pour les personnes malvoyantes.',
    );
    expect(screen.queryByRole('dialog', { name: 'Publication programmée' })).toBeNull();
  });

  it('edits the thread of a draft in the "Créer un fil" dialog, then saves it', async () => {
    const user = userEvent.setup();
    openTestSession();
    const postId = THREAD_POST?.id ?? '';
    await renderApp({ path: `/publier/${postId}` });

    await screen.findByText('3 messages enchaînés, publiés en fil sur X');
    await user.click(screen.getByRole('button', { name: 'Modifier le fil' }));
    const dialog = screen.getByRole('dialog', { name: 'Créer un fil' });
    expect(within(dialog).getByRole('textbox', { name: 'Message principal' })).toHaveValue(
      THREAD_POST?.body,
    );
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter une réponse' }));
    await user.keyboard('Résultat jeudi.');
    await user.click(within(dialog).getByRole('button', { name: 'Monter\u00a0: Réponse 3' }));
    await user.click(within(dialog).getByRole('button', { name: 'Insérer le fil' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('4 messages enchaînés, publiés en fil sur X')).toBeInTheDocument();
    expect(composeDraftStore.getState().draft?.thread).toEqual([
      THREAD_POST?.thread[0],
      'Résultat jeudi.',
      THREAD_POST?.thread[1],
    ]);
    await waitFor(
      () => {
        expect(mockPostsState.savedPosts.get(postId)?.thread).toHaveLength(3);
      },
      { timeout: AUTOSAVE_WAIT_MS },
    );
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
  });

  it('keeps the thread when the "Créer un fil" dialog is cancelled', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();

    await user.click(screen.getByRole('button', { name: 'Créer un fil' }));
    await user.type(screen.getByRole('textbox', { name: 'Réponse 1' }), 'Perdue');
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      screen.getByText('Sur X, un texte long passe mieux découpé en fil.'),
    ).toBeInTheDocument();
    expect(composeDraftStore.getState().draft?.thread).toEqual([]);
  });

  it('tells a reply too long for X under the thread, and focuses its button', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(chipOf('X'));
    await user.type(contentBox(), 'Les 5 étapes du verre soufflé.');
    await user.click(screen.getByRole('button', { name: 'Créer un fil' }));
    await user.click(screen.getByRole('textbox', { name: 'Réponse 1' }));
    await user.paste('a'.repeat(300));
    await user.click(screen.getByRole('button', { name: 'Insérer le fil' }));

    await user.click(modeButton('Publier maintenant'));
    await user.click(primaryButton('Publier maintenant'));

    const editThread = screen.getByRole('button', { name: 'Modifier le fil' });
    expect(editThread).toHaveAccessibleDescription('1 message trop long pour X');
    expect(editThread).toHaveFocus();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the full preview, then goes back to the editor', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    const openButton = screen.getByRole('button', { name: 'Aperçu plein écran' });

    await user.click(openButton);

    const preview = screen.getByRole('dialog', { name: 'Aperçu' });
    expect(
      within(preview).getByText('Jeudi 31 décembre à 16 h 00 · 4 comptes'),
    ).toBeInTheDocument();
    expect(within(preview).getAllByRole('region')).toHaveLength(4);
    expect(within(preview).getByRole('button', { name: 'Programmer' })).toBeEnabled();

    await user.click(within(preview).getByRole('button', { name: 'Retour à l’édition' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(contentBox()).toHaveValue(NEW_YEAR?.body);
  });

  it('schedules the post from the full preview', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2030-12-10' } });
    await user.click(screen.getByRole('button', { name: 'Aperçu plein écran' }));
    const preview = screen.getByRole('dialog', { name: 'Aperçu' });
    expect(
      within(preview).getByText('Mardi 10 décembre à 16 h 00 · 4 comptes'),
    ).toBeInTheDocument();

    await user.click(within(preview).getByRole('button', { name: 'Programmer' }));

    expect(await screen.findByRole('dialog', { name: 'Publication programmée' })).toBeVisible();
    expect(screen.queryByRole('dialog', { name: 'Aperçu' })).toBeNull();
  });

  it('goes back to the editor from the full preview to tell what the post lacks', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    const [firstChip] = await findAccountChips();
    await user.click(screen.getByRole('button', { name: 'Aperçu plein écran' }));

    await user.click(
      within(screen.getByRole('dialog', { name: 'Aperçu' })).getByRole('button', {
        name: 'Programmer',
      }),
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('group', { name: 'Publier sur' })).toHaveAccessibleDescription(
      'Choisissez au moins un compte.',
    );
    expect(firstChip).toHaveFocus();
  });

  it('lets a viewer open the full preview without its action', async () => {
    const user = userEvent.setup();
    openTestSession();
    sessionStore.getState().openSession({
      response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role: 'viewer' } }),
    });
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });

    await user.click(screen.getByRole('button', { name: 'Aperçu plein écran' }));

    const preview = screen.getByRole('dialog', { name: 'Aperçu' });
    expect(within(preview).queryByRole('button', { name: 'Programmer' })).toBeNull();
  });
});

describe('ComposePage on a tablet', () => {
  let media: MatchMediaMock | undefined;

  beforeEach(() => {
    media = mockMatchMedia([TABLET_ONLY_MEDIA]);
  });

  afterEach(() => {
    media?.restore();
    media = undefined;
  });

  it('writes the post without breadcrumb nor column on the right, as the TabletCompose mockup', async () => {
    openTestSession();

    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });

    const main = screen.getByRole('main');
    expect(within(main).queryByText('Publications / Modifier le brouillon')).toBeNull();
    const views = screen.getByRole('group', { name: 'Vue de l’éditeur' });
    expect(within(views).getByRole('button', { name: 'Écrire' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(views).getByRole('button', { name: 'Aperçu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.queryByRole('button', { name: 'Aperçu plein écran' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Aperçu' })).toBeNull();
    expect(screen.queryByText('CONSEIL')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Fil de publications' })).toBeInTheDocument();
    expect(primaryButton('Programmer')).toBeEnabled();
    expect(await findAxeViolations(main)).toEqual([]);
  });

  it('shows the preview in place of the text, then the text again', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });

    await user.click(screen.getByRole('button', { name: 'Aperçu' }));

    const preview = screen.getByRole('heading', { name: 'Aperçu' }).closest('section');
    expect(preview).toBeInstanceOf(HTMLElement);
    expect(screen.queryByRole('textbox', { name: 'Contenu' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Fil de publications' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Publier sur' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Programmation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'LinkedIn' })).toBeInTheDocument();
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Écrire' }));

    expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    expect(screen.queryByRole('heading', { name: 'Aperçu' })).toBeNull();
  });

  it('goes back to the text from the preview to tell what the post lacks', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    const [firstChip] = await findAccountChips();
    await user.click(screen.getByRole('button', { name: 'Aperçu' }));

    await user.click(primaryButton('Programmer'));

    expect(screen.getByRole('button', { name: 'Écrire' })).toHaveAttribute('aria-pressed', 'true');
    expect(contentBox()).toHaveAccessibleDescription('Écrivez le texte de la publication.');
    expect(firstChip).toHaveFocus();
  });

  it('shows the desktop editor once the window grows past the tablet', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    await findAccountChips();
    await user.click(screen.getByRole('button', { name: 'Aperçu' }));

    act(() => {
      media?.setMatching([]);
    });

    expect(screen.getByText('Publications / Nouvelle publication')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aperçu plein écran' })).toBeInTheDocument();
    expect(contentBox()).toBeInTheDocument();
    expect(screen.getByText('CONSEIL')).toBeInTheDocument();
  });
});

describe('ComposePage on a phone', () => {
  let media: MatchMediaMock | undefined;

  beforeEach(() => {
    media = mockMatchMedia([PHONE_MEDIA]);
  });

  afterEach(() => {
    media?.restore();
    media = undefined;
  });

  /**
   * Gives the primary button of a phone, in the bar at the bottom, after the sections.
   *
   * @param name Label of the button, such as « Programmer sur 4 comptes ».
   * @returns The button.
   */
  function bottomButton(name: string): HTMLElement {
    const buttons = screen.getAllByRole('button', { name });
    const last = buttons.at(-1);
    if (!last) {
      throw new Error(`No button ${name}.`);
    }
    return last;
  }

  it('writes the post between « Annuler » and the bottom button, as the MobileCompose mockup', async () => {
    openTestSession();

    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });

    expect(screen.getByRole('link', { name: 'Annuler' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('heading', { level: 1, name: 'Modifier le brouillon' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Aperçu' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByText('Publications / Modifier le brouillon')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Aperçu plein écran' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Vue de l’éditeur' })).toBeNull();
    expect(screen.queryByText('CONSEIL')).toBeNull();
    expect(screen.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(2);
    expect(bottomButton('Programmer sur 4 comptes')).toBeEnabled();
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
  });

  it('shows the preview in place of the text, then the text again', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    const switchButton = screen.getByRole('button', { name: 'Aperçu' });

    await user.click(switchButton);

    expect(switchButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'Aperçu' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Contenu' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Fil de publications' })).toBeNull();

    await user.click(switchButton);

    expect(switchButton).toHaveAttribute('aria-pressed', 'false');
    expect(contentBox()).toHaveValue(NEW_YEAR?.body);
  });

  it('tells what the post lacks from the bottom button, back on the text', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    const [firstChip] = await findAccountChips();
    await user.click(screen.getByRole('button', { name: 'Aperçu' }));

    await user.click(bottomButton('Programmer'));

    expect(screen.getByRole('button', { name: 'Aperçu' })).toHaveAttribute('aria-pressed', 'false');
    expect(contentBox()).toHaveAccessibleDescription('Écrivez le texte de la publication.');
    expect(firstChip).toHaveFocus();
  });

  it('counts the accounts in the bottom button, and keeps the label of the other modes', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: '/publier' });
    const [firstChip] = await findAccountChips();
    if (!firstChip) {
      throw new Error('No chip.');
    }

    await user.click(firstChip);

    expect(bottomButton('Programmer sur 1 compte')).toBeEnabled();

    await user.click(screen.getByRole('button', { name: /^Programmation/u }));
    await user.click(modeButton('Brouillon'));
    await user.click(screen.getByRole('button', { name: 'Valider l’horaire' }));

    expect(screen.getByRole('button', { name: /^Programmation/u })).toHaveTextContent(
      'Programmation Brouillon',
    );
    expect(bottomButton('Enregistrer le brouillon')).toBeEnabled();
  });

  it('chooses the date in the « Quand publier ? » panel, as the MobileCompose mockup', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    const scheduleButton = screen.getByRole('button', { name: /^Programmation/u });
    expect(scheduleButton).toHaveTextContent('Programmation Jeudi 31 déc. à 16 h 00');
    expect(screen.queryByRole('group', { name: 'Programmation' })).toBeNull();

    await user.click(scheduleButton);

    const panel = screen.getByRole('dialog', { name: 'Quand publier\u00a0?' });
    fireEvent.change(within(panel).getByLabelText('Date'), { target: { value: '2027-01-08' } });
    expect(within(panel).getByText(/^Créneaux habituels/u)).toBeInTheDocument();
    expect(await findAxeViolations(panel)).toEqual([]);

    await user.click(within(panel).getByRole('button', { name: 'Valider l’horaire' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(scheduleButton).toHaveTextContent('Programmation Vendredi 8 janv. à 16 h 00');
  });

  it('tells a missing date under the « Programmation » button, and focuses it', async () => {
    const user = userEvent.setup();
    openTestSession();
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });
    await user.click(screen.getByRole('button', { name: /^Programmation/u }));
    const panel = screen.getByRole('dialog', { name: 'Quand publier\u00a0?' });
    fireEvent.change(within(panel).getByLabelText('Date'), { target: { value: '' } });
    await user.click(within(panel).getByRole('button', { name: 'Valider l’horaire' }));

    await user.click(bottomButton('Programmer sur 4 comptes'));

    const scheduleButton = screen.getByRole('button', { name: /^Programmation/u });
    expect(scheduleButton).toHaveTextContent('Programmation Date à choisir');
    expect(scheduleButton).toHaveAccessibleDescription('Choisissez une date et une heure.');
    expect(scheduleButton).toHaveFocus();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows no bottom button to a viewer', async () => {
    openTestSession();
    sessionStore.getState().openSession({
      response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role: 'viewer' } }),
    });
    await renderApp({ path: `/publier/${NEW_YEAR?.id ?? ''}` });
    await waitFor(() => {
      expect(contentBox()).toHaveValue(NEW_YEAR?.body);
    });

    expect(screen.queryAllByRole('button', { name: /^Programmer/u })).toEqual([]);
    expect(screen.getByRole('button', { name: 'Aperçu' })).toBeEnabled();
  });
});
