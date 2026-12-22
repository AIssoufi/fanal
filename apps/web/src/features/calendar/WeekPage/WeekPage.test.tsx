import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { PHONE_MEDIA } from '../../../styles/media';
import { findAxeViolations } from '../../../test/axe';
import { mockMatchMedia } from '../../../test/media';
import { renderApp } from '../../../test/router';
import {
  buildSessionResponse,
  openEditorTestSession,
  openReviewedEditorTestSession,
  openTestSession,
  openViewerTestSession,
} from '../../../test/session';

/** Thursday 3 December 2026, 9 h in Paris, the day of the CalendarWeek mockup. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Line of the time it is, in the hours of a day, apart from the decorations of the posts. */
const NOW_LINE_SELECTOR = ':scope > div > [aria-hidden="true"]';

/** Ids of the posts of the mocks that the tests pick. */
const IDS = {
  failed: '3f0a1b2c-0006-4d5e-9f60-718293a4b5c6',
  coulisses: '3f0a1b2c-0007-4d5e-9f60-718293a4b5c6',
  portrait: '3f0a1b2c-0008-4d5e-9f60-718293a4b5c6',
};

/**
 * Finds a day of the week by its name.
 *
 * @param name The day in full, « jeudi 3 décembre ».
 * @returns Its column.
 */
function dayColumn(name: string): HTMLElement {
  const column = screen.getByText(name).closest('li');
  if (!(column instanceof HTMLElement)) {
    throw new Error(`No day ${name}.`);
  }
  return column;
}

/**
 * Lists the posts of a day.
 *
 * @param name The day in full, « jeudi 3 décembre ».
 * @returns The buttons of its posts.
 */
function postsOf(name: string): HTMLElement[] {
  return within(dayColumn(name)).queryAllByRole('button');
}

/**
 * Finds a post of a day by its title.
 *
 * @param params The day in full and the title of the post.
 * @param params.day The day.
 * @param params.title The title.
 * @returns Its button.
 */
function postButton({ day, title }: { day: string; title: string }): HTMLElement {
  const button = postsOf(day).find((post) => post.textContent.includes(title));
  if (!button) {
    throw new Error(`No ${title} on ${day}.`);
  }
  return button;
}

/**
 * Finds the detail of the post picked.
 *
 * @param title Title of the post.
 * @returns The detail.
 */
async function findDetail(title: string): Promise<HTMLElement> {
  return screen.findByRole('complementary', { name: title });
}

describe('WeekPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the week of the CalendarWeek mockup, with the next post in detail', async () => {
    await renderApp({ path: '/calendrier?vue=semaine' });

    expect(document.title).toBe('Fanal, calendrier');
    const main = screen.getByRole('main');
    expect(within(main).getByText('Planification')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Semaine du 30 novembre' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semaine' })).toHaveAttribute('aria-pressed', 'true');
    expect(dayColumn('jeudi 3 décembre')).toHaveAttribute('aria-current', 'date');
    const detail = await findDetail('Portrait de verrier');
    expect(postsOf('mardi 1er décembre').map((post) => post.textContent)).toEqual([
      '09:30 · PubliéeCoulisses de l’atelier',
    ]);
    expect(postsOf('jeudi 3 décembre').map((post) => post.textContent)).toEqual([
      '12:00 · ProgramméePortrait de verrier',
      '18:00 · ProgramméeSoufflage en direct',
    ]);
    expect(postsOf('samedi 5 décembre').map((post) => post.textContent)).toEqual([
      '10:00 · ProgramméeOuverture du week-end',
      '10:00 · ÉchecOuverture du week-end',
    ]);
    expect(postsOf('dimanche 6 décembre')).toEqual([]);
    expect(postButton({ day: 'jeudi 3 décembre', title: 'Portrait' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(detail).getByText('Programmée')).toBeInTheDocument();
    expect(within(detail).getByText('Par Camille Roux')).toBeInTheDocument();
    expect(within(detail).getByText('Jeudi 3 décembre à 12 h 00')).toBeInTheDocument();
    expect(within(detail).getByText(/^Rencontre avec Paul/u)).toBeInTheDocument();
    expect(within(detail).getByRole('link', { name: 'Modifier' })).toHaveAttribute(
      'href',
      `/publier/${IDS.portrait}`,
    );
    expect(await findAxeViolations(main)).toEqual([]);
  });

  it('places the posts at their time, side by side when they would cover each other', async () => {
    await renderApp({ path: '/calendrier?vue=semaine' });
    await findDetail('Portrait de verrier');

    const [scheduled, failed] = postsOf('samedi 5 décembre');
    expect(scheduled?.parentElement).toHaveStyle({
      top: '114px',
      left: 'calc(4px + (100% - 8px) / 2 * 0)',
      width: 'calc((100% - 8px) / 2)',
    });
    expect(failed?.parentElement).toHaveStyle({ left: 'calc(4px + (100% - 8px) / 2 * 1)' });
    expect(postButton({ day: 'jeudi 3 décembre', title: 'Soufflage' }).parentElement).toHaveStyle({
      top: '562px',
      width: 'calc((100% - 8px) / 1)',
    });
    const nowLine = dayColumn('jeudi 3 décembre').querySelector(NOW_LINE_SELECTOR);
    expect(nowLine).toHaveStyle({ top: '56px' });
    expect(dayColumn('vendredi 4 décembre').querySelector(NOW_LINE_SELECTOR)).toBeNull();
  });

  it('details the post picked, without « Modifier » once published', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier?vue=semaine' });
    await findDetail('Portrait de verrier');

    await user.click(postButton({ day: 'mardi 1er décembre', title: 'Coulisses' }));

    const detail = await findDetail('Coulisses de l’atelier');
    expect(history.location.href).toBe(
      `/calendrier?vue=semaine&jour=2026-12-03&publication=${IDS.coulisses}`,
    );
    expect(within(detail).getByText('Publiée')).toBeInTheDocument();
    expect(within(detail).getByText('Mardi 1er décembre à 09 h 30')).toBeInTheDocument();
    expect(
      within(detail)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['fFacebook', 'inLinkedIn']);
    expect(within(detail).queryByRole('link', { name: 'Modifier' })).toBeNull();
    expect(postButton({ day: 'mardi 1er décembre', title: 'Coulisses' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(postButton({ day: 'jeudi 3 décembre', title: 'Portrait' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('details the post of the address, a failed one included', async () => {
    await renderApp({
      path: `/calendrier?vue=semaine&jour=2026-12-05&publication=${IDS.failed}`,
    });

    const detail = await findDetail('Ouverture du week-end');
    expect(within(detail).getByText('Échec')).toBeInTheDocument();
    expect(within(detail).getByText('Par Hugo Martin')).toBeInTheDocument();
    expect(within(detail).getByRole('link', { name: 'Modifier' })).toHaveAttribute(
      'href',
      `/publier/${IDS.failed}`,
    );
  });

  it('opens the full preview of the post detailed, then goes back to the calendar', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/calendrier?vue=semaine' });
    await findDetail('Portrait de verrier');

    await user.click(screen.getByRole('button', { name: 'Voir l’aperçu' }));

    const preview = screen.getByRole('dialog', { name: 'Aperçu' });
    expect(within(preview).getByText('Jeudi 3 décembre à 12 h 00 · 1 compte')).toBeInTheDocument();
    expect(await within(preview).findByRole('region', { name: 'LinkedIn' })).toBeInTheDocument();
    expect(within(preview).queryByRole('button', { name: 'Programmer' })).toBeNull();

    await user.click(within(preview).getByRole('button', { name: 'Retour au calendrier' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('complementary', { name: 'Portrait de verrier' })).toBeInTheDocument();
  });

  it('copies a published post into a new draft, opened in the editor', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({
      path: `/calendrier?vue=semaine&publication=${IDS.coulisses}`,
    });
    const detail = await findDetail('Coulisses de l’atelier');

    await user.click(within(detail).getByRole('button', { name: 'Dupliquer' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Modifier le brouillon' }),
    ).toBeInTheDocument();
    expect(history.location.pathname).toMatch(/^\/publier\/[0-9a-f-]{36}$/u);
    expect(history.location.pathname).not.toContain(IDS.coulisses);
    expect(await screen.findByRole('textbox', { name: 'Contenu' })).toHaveValue(
      'Une journée à l’atelier, du four à la boutique. Merci à toute l’équipe qui rend chaque pièce unique.',
    );
  });

  /**
   * Moves the post detailed to another day, by its dialog.
   *
   * @param date The new day, `YYYY-MM-DD`.
   */
  async function moveDetailedPostTo(date: string): Promise<void> {
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Déplacer' }));
    const dialog = screen.getByRole('dialog', { name: 'Déplacer la publication' });
    const field = within(dialog).getByLabelText('Date');
    await user.clear(field);
    await user.type(field, date);
    await user.click(within(dialog).getByRole('button', { name: 'Déplacer' }));
  }

  it('moves a post to another week, which it shows with the detail, then undoes it', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier?vue=semaine' });
    await findDetail('Portrait de verrier');

    await moveDetailedPostTo('2026-12-09');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Semaine du 7 décembre' }),
    ).toBeInTheDocument();
    const detail = await findDetail('Portrait de verrier');
    expect(within(detail).getByText('Mercredi 9 décembre à 12 h 00')).toBeInTheDocument();
    expect(history.location.href).toBe(
      `/calendrier?vue=semaine&jour=2026-12-09&publication=${IDS.portrait}`,
    );
    expect(postsOf('mercredi 9 décembre')).toHaveLength(1);
    await waitFor(() => {
      expect(within(detail).getByRole('button', { name: 'Déplacer' })).toHaveFocus();
    });

    await user.click(
      within(await screen.findByRole('status')).getByRole('button', { name: 'Annuler' }),
    );

    expect(await screen.findByText('Jeudi 3 décembre à 12 h 00')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Semaine du 30 novembre' }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/^Déplacement annulé/u)).toBeInTheDocument();
  });

  it('moves a post within the week, the same entry of the history', async () => {
    const { history } = await renderApp({ path: '/calendrier?vue=semaine' });
    await findDetail('Portrait de verrier');

    await moveDetailedPostTo('2026-12-04');

    const detail = await findDetail('Portrait de verrier');
    expect(await within(detail).findByText('Vendredi 4 décembre à 12 h 00')).toBeInTheDocument();
    expect(postsOf('vendredi 4 décembre')).toHaveLength(1);
    expect(postsOf('jeudi 3 décembre')).toHaveLength(1);
    expect(history.length).toBe(1);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Déplacer' })).toHaveFocus();
    });
  });

  it('tells an editor whose posts need a review why an approved post stays', async () => {
    await openReviewedEditorTestSession();
    await renderApp({ path: '/calendrier?vue=semaine' });

    const detail = await findDetail('Portrait de verrier');
    expect(
      within(detail).getByText(/^Une publication déjà validée ne se déplace pas/u),
    ).toBeInTheDocument();
    expect(within(detail).queryByRole('button', { name: 'Déplacer' })).toBeNull();
    expect(within(detail).queryByRole('link', { name: 'Modifier' })).toBeNull();
  });

  /**
   * Opens the week of an editor whose posts need a review, then « Annuler la programmation ? ».
   *
   * @returns The user, the button of the detail and the dialog.
   */
  async function askToUnschedule() {
    const user = userEvent.setup();
    await openReviewedEditorTestSession();
    await renderApp({ path: '/calendrier?vue=semaine' });
    const opener = within(await findDetail('Portrait de verrier')).getByRole('button', {
      name: 'Annuler la programmation',
    });
    await user.click(opener);
    return { user, opener, dialog: screen.getByRole('alertdialog') };
  }

  it('takes an approved post back to the drafts, the focus on « Déplacer »', async () => {
    const { user, dialog } = await askToUnschedule();

    await user.click(within(dialog).getByRole('button', { name: 'Annuler la programmation' }));

    expect(await screen.findByText(/^Programmation annulée\./u)).toBeInTheDocument();
    const detail = await findDetail('Portrait de verrier');
    await waitFor(() => {
      expect(within(detail).getByRole('button', { name: 'Déplacer' })).toHaveFocus();
    });
    expect(within(detail).getByText('Brouillon')).toBeInTheDocument();
    expect(within(detail).getByText('Jeudi 3 décembre à 12 h 00')).toBeInTheDocument();
    expect(within(detail).getByRole('link', { name: 'Modifier' })).toBeInTheDocument();
    expect(screen.queryByText(/ne se déplace pas/u)).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('keeps an approved post scheduled', async () => {
    const { user, opener, dialog } = await askToUnschedule();

    await user.click(within(dialog).getByRole('button', { name: 'Garder la programmation' }));

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(opener).toBeInTheDocument();
    expect(within(await findDetail('Portrait de verrier')).getByText('Programmée')).toBeVisible();
  });

  it('reads the week again when the approved post is already gone', async () => {
    const { user, dialog } = await askToUnschedule();
    const onRead = vi.fn();
    server.use(
      http.post(apiUrl('/posts/{post_id}/unschedule'), () =>
        HttpResponse.json({}, { status: 409 }),
      ),
      http.get(apiUrl('/calendar'), () => {
        onRead();
        return undefined;
      }),
    );

    await user.click(within(dialog).getByRole('button', { name: 'Annuler la programmation' }));

    expect(await screen.findByText(/^Trop tard pour annuler/u)).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await waitFor(() => {
      expect(onRead).toHaveBeenCalled();
    });
  });

  it('lets an editor without review move a post', async () => {
    await openEditorTestSession();
    await renderApp({ path: '/calendrier?vue=semaine' });

    const detail = await findDetail('Portrait de verrier');
    expect(within(detail).getByRole('button', { name: 'Déplacer' })).toBeInTheDocument();
    expect(within(detail).getByRole('link', { name: 'Modifier' })).toBeInTheDocument();
    expect(within(detail).queryByRole('button', { name: 'Annuler la programmation' })).toBeNull();
  });

  it('has neither « Déplacer » nor a reason for a viewer', async () => {
    await openViewerTestSession();
    await renderApp({ path: '/calendrier?vue=semaine' });

    const detail = await findDetail('Portrait de verrier');
    expect(within(detail).queryByRole('button', { name: 'Déplacer' })).toBeNull();
    expect(screen.queryByText(/ne se déplace pas/u)).toBeNull();
  });

  it('goes from week to week, then back to today', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier?vue=semaine' });
    await findDetail('Portrait de verrier');

    await user.click(screen.getByRole('button', { name: 'Semaine suivante' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Semaine du 7 décembre' }),
    ).toBeInTheDocument();
    expect(history.location.href).toBe('/calendrier?vue=semaine&jour=2026-12-07');
    expect(await findDetail('Fil\u00a0: 5 étapes du verre soufflé')).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { current: 'date' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    await user.click(screen.getByRole('button', { name: 'Semaine précédente' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Semaine du 23 novembre' }),
    ).toBeInTheDocument();
    expect(history.location.href).toBe('/calendrier?vue=semaine&jour=2026-11-23');
    expect(await screen.findByText('Aucune publication cette semaine.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Aujourd’hui' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Semaine du 30 novembre' }),
    ).toBeInTheDocument();
    expect(history.location.href).toBe('/calendrier?vue=semaine');
    expect(await findDetail('Portrait de verrier')).toBeInTheDocument();
  });

  it('switches to the month of the day shown', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier?vue=semaine&jour=2027-01-20' });

    await user.click(screen.getByRole('button', { name: 'Mois' }));

    expect(history.location.href).toBe('/calendrier?jour=2027-01-20');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Janvier 2027' }),
    ).toBeInTheDocument();
  });

  it('tells that the next week is loading', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/calendrier?vue=semaine' });
    await findDetail('Portrait de verrier');
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(apiUrl('/calendar'), async () => {
        await gate;
        return HttpResponse.json({ items: [] });
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Semaine suivante' }));

    const week = screen.getByRole('region', { name: 'Semaine' });
    expect(week).toHaveAttribute('aria-busy', 'true');
    expect(within(week).queryAllByRole('button')).toEqual([]);
    // The posts of the previous week neither show nor stay in detail.
    expect(screen.queryByRole('complementary', { name: 'Portrait de verrier' })).toBeNull();
    expect(screen.queryByText('Aucune publication cette semaine.')).toBeNull();
    release();
    await waitFor(() => {
      expect(week).toHaveAttribute('aria-busy', 'false');
    });
    expect(screen.getByText('Aucune publication cette semaine.')).toBeInTheDocument();
  });

  it('reads the week without « Modifier » nor « Nouvelle publication » for a viewer', async () => {
    sessionStore.getState().openSession({
      response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role: 'viewer' } }),
    });
    await renderApp({ path: '/calendrier?vue=semaine' });

    const detail = await findDetail('Portrait de verrier');
    expect(within(detail).queryByRole('link', { name: 'Modifier' })).toBeNull();
    expect(within(detail).queryByRole('button', { name: 'Dupliquer' })).toBeNull();
    expect(within(detail).getByRole('button', { name: 'Voir l’aperçu' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('main')).queryByRole('link', { name: 'Nouvelle publication' }),
    ).toBeNull();
  });

  it('shows the server error page when the week cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/calendar'), () => new HttpResponse(null, { status: 500 })));

    await renderApp({ path: '/calendrier?vue=semaine' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });
});

describe('WeekPage on a phone', () => {
  let media: ReturnType<typeof mockMatchMedia>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
    media = mockMatchMedia([PHONE_MEDIA]);
  });

  afterEach(() => {
    media.restore();
    vi.useRealTimers();
  });

  it('shows the detail first, then the days that have posts, one under the other', async () => {
    await renderApp({ path: `/calendrier?vue=semaine&publication=${IDS.coulisses}` });

    const detail = await findDetail('Coulisses de l’atelier');
    expect(screen.queryByRole('region', { name: 'Semaine' })).toBeNull();
    expect(
      within(screen.getByRole('main'))
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Coulisses de l’atelier',
      'Mardi 1er décembre',
      'Aujourd’hui, jeudi 3 décembre',
      'Samedi 5 décembre',
    ]);
    const today = screen.getByRole('region', { name: 'Aujourd’hui, jeudi 3 décembre' });
    expect(
      within(today)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      '12:00Portrait de verrierProgrammée · LinkedIn',
      '18:00Soufflage en directProgrammée · TikTok',
    ]);
    expect(within(detail).getByText('Mardi 1er décembre à 09 h 30')).toBeInTheDocument();
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
  });

  it('moves a post of the list', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/calendrier?vue=semaine' });
    await findDetail('Portrait de verrier');

    await user.click(screen.getByRole('button', { name: /^Déplacer «\sSoufflage en direct/u }));

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/^«\sSoufflage en direct/u);
    expect(screen.queryByRole('button', { name: /^Déplacer «\sCoulisses/u })).toBeNull();
  });

  it('details the post picked in the list', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier?vue=semaine' });
    await findDetail('Portrait de verrier');

    await user.click(screen.getByRole('link', { name: /Coulisses de l’atelier/ }));

    expect(await findDetail('Coulisses de l’atelier')).toBeInTheDocument();
    expect(history.location.href).toBe(
      `/calendrier?vue=semaine&jour=2026-12-01&publication=${IDS.coulisses}`,
    );
  });
});
