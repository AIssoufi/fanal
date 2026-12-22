import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import {
  openEditorTestSession,
  openReviewedEditorTestSession,
  openTestSession,
  openViewerTestSession,
} from '../../../test/session';
import { closedDay } from './MonthGrid/MonthGrid.css';

/** Thursday 3 December 2026, 10:20 in Paris, the time of the boards. */
const NOW = new Date('2026-12-03T09:20:00Z');

/** Route of the move in the mocks. */
const MOVE_ROUTE = apiUrl('/posts/{post_id}/move');

/** A mouse whose primary button is down. */
const PRESSED_MOUSE = { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 };

/** Finds a day of the grid, « 2026-12-18 ». */
function dayCell(date: string): HTMLElement {
  const cell = document.querySelector<HTMLElement>(`[data-drop-day="${date}"]`);
  if (!cell) {
    throw new Error(`No day ${date}.`);
  }
  return cell;
}

/** Finds the link of a post by its title, in the whole month or in a day. */
function findPost(title: string, date?: string): HTMLElement | undefined {
  const root = date === undefined ? document.body : dayCell(date);
  return [...root.querySelectorAll<HTMLElement>('[data-post-id]')].find((link) =>
    link.textContent.includes(title),
  );
}

/** Finds the link of a post, or fails. */
function getPost(title: string, date?: string): HTMLElement {
  const link = findPost(title, date);
  if (!link) {
    throw new Error(`No post ${title}.`);
  }
  return link;
}

/** Holds a post, without any target yet. */
function lift(title: string): void {
  document.elementsFromPoint = () => [];
  fireEvent.pointerDown(getPost(title), { ...PRESSED_MOUSE, clientX: 100, clientY: 100 });
  fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 110, clientY: 100 });
}

/** Moves the post held over an element, or out of every target. */
function aimAt(element: Element | undefined): void {
  document.elementsFromPoint = () => (element ? [element] : []);
  fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 200, clientY: 200 });
}

/** Releases the post held, with the click that the browser sends after. */
function release(): void {
  fireEvent.pointerUp(window, { ...PRESSED_MOUSE, buttons: 0, clientX: 200, clientY: 200 });
  fireEvent.click(document.body);
}

/** Drags a post to a day. */
function dragTo(title: string, date: string): void {
  lift(title);
  aimAt(dayCell(date));
  release();
}

/** Reads the live region of the drag. */
function announcement(): string | null | undefined {
  return document.querySelector('p[aria-live="polite"]')?.textContent;
}

/** Opens the month and waits for its posts. */
async function openMonth(path = '/calendrier') {
  const view = await renderApp({ path });
  await waitFor(() => {
    expect(findPost('Portrait de verrier')).toBeDefined();
  });
  return view;
}

/** Counts the moves that reach the mocks, which still answer them. */
function recordMoves(): unknown[] {
  const sent: unknown[] = [];
  server.use(
    http.post(MOVE_ROUTE, async ({ request }) => {
      sent.push(await request.clone().json());
      return undefined;
    }),
  );
  return sent;
}

/** Holds the answers to the moves until they are let go. */
function holdMoves(): () => void {
  let letGo: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    letGo = resolve;
  });
  server.use(
    http.post(MOVE_ROUTE, async () => {
      await gate;
      return undefined;
    }),
  );
  return letGo;
}

describe('CalendarPage, dragging a post', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('shows the place left behind, the day aimed at with the time kept, and the closed days', async () => {
    await openMonth();

    lift('Nouvelles suspensions');
    expect(getPost('Nouvelles suspensions', '2026-12-10')).toHaveTextContent('09:30 · Déplacement');
    aimAt(dayCell('2026-12-18'));

    expect(within(dayCell('2026-12-18')).getByText('09:30')).toBeInTheDocument();
    aimAt(dayCell('2026-12-02'));
    expect(within(dayCell('2026-12-18')).queryByText('09:30')).toBeNull();
    expect(within(dayCell('2026-12-02')).getByText('Jour passé')).toBeInTheDocument();
    aimAt(dayCell('2027-01-01'));
    expect(within(dayCell('2027-01-01')).getByText('Autre mois')).toBeInTheDocument();
  });

  it('moves the post at once, keeps its time, then offers « Annuler »', async () => {
    const sent = recordMoves();
    const { history } = await openMonth();

    dragTo('Idées cadeaux de Noël', '2026-12-18');

    const link = getPost('Idées cadeaux de Noël', '2026-12-18');
    expect(link).toHaveFocus();
    expect(findPost('Idées cadeaux de Noël', '2026-12-15')).toBeUndefined();
    expect(
      await screen.findByText(/^Publication déplacée au vendredi 18\sdécembre à 11\sh\s00\.$/u),
    ).toBeInTheDocument();
    expect(sent).toEqual([
      { scheduled_at: '2026-12-18T10:00:00.000Z', seen_scheduled_at: '2026-12-15T10:00:00Z' },
    ]);
    expect(history.location.pathname + history.location.search).toBe('/calendrier');
    expect(getPost('Idées cadeaux de Noël', '2026-12-18')).toHaveFocus();
    expect(announcement()).toBe('');
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Annuler' }));
    expect(await screen.findByText(/^Déplacement annulé/u)).toBeInTheDocument();
    expect(findPost('Idées cadeaux de Noël', '2026-12-15')).toBeDefined();
  });

  it('says « Enregistrement… » once saving lasts, and does not lift the post meanwhile', async () => {
    const letGo = holdMoves();
    await openMonth();

    dragTo('Idées cadeaux de Noël', '2026-12-18');
    const link = getPost('Idées cadeaux de Noël', '2026-12-18');
    expect(link).not.toHaveTextContent('Enregistrement…');
    await waitFor(() => {
      expect(link).toHaveTextContent('Enregistrement…');
    });
    lift('Idées cadeaux de Noël');
    expect(link).not.toHaveTextContent('Déplacement');
    release();
    lift('Horaires des fêtes');
    expect(getPost('Horaires des fêtes')).toHaveTextContent('Déplacement');
    fireEvent.keyDown(window, { key: 'Escape' });
    release();
    letGo();

    expect(await screen.findByText(/^Publication déplacée/u)).toBeInTheDocument();
    expect(getPost('Idées cadeaux de Noël', '2026-12-18')).toHaveTextContent('11:00 · Programmée');
  });

  it.each([
    ['the server fails', () => HttpResponse.json({}, { status: 500 })],
    ['the network is down', () => HttpResponse.error()],
  ])('puts the post back when %s, and « Réessayer » plays the move again', async (_name, fail) => {
    server.use(http.post(MOVE_ROUTE, fail, { once: true }));
    await openMonth();

    dragTo('Idées cadeaux de Noël', '2026-12-18');

    expect(await screen.findByText('Impossible de déplacer la publication.')).toBeInTheDocument();
    expect(getPost('Idées cadeaux de Noël', '2026-12-15')).toHaveFocus();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(
      await screen.findByText(/^Publication déplacée au vendredi 18\sdécembre/u),
    ).toBeInTheDocument();
    expect(findPost('Idées cadeaux de Noël', '2026-12-18')).toBeDefined();
  });

  it.each([
    ['post-changed', 409, /^Cette publication a changé entre-temps/u],
    ['post-already-sent', 409, /^Trop tard pour déplacer/u],
    ['post-move-failed-post', 409, /^Cette publication est en échec\s: sa date n’a pas changé/u],
    ['post-move-admin-only', 403, /^Cette publication est en cours de validation/u],
  ])('puts the post back when the API answers %s', async (code, status, message) => {
    server.use(
      http.post(MOVE_ROUTE, () =>
        HttpResponse.json(
          { type: `https://fanal.issoufi.fr/problems/${code}`, status },
          { status, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    await openMonth();

    dragTo('Idées cadeaux de Noël', '2026-12-18');

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(findPost('Idées cadeaux de Noël', '2026-12-15')).toBeDefined();
  });

  it.each([
    ['2026-12-02', 'Ce jour est passé. Choisissez aujourd’hui ou un jour à venir.'],
    [
      '2027-01-02',
      'Ce jour est dans un autre mois. Maintenez la publication sur la flèche pour y aller.',
    ],
  ])('refuses a drop on %s and says why, without a request', async (date, message) => {
    const sent = recordMoves();
    await openMonth();

    dragTo('Idées cadeaux de Noël', date);

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(getPost('Idées cadeaux de Noël', '2026-12-15')).toHaveFocus();
    expect(announcement()).toBe('');
    expect(sent).toEqual([]);
  });

  it('asks for another time after a drop on today once the time has passed', async () => {
    const sent = recordMoves();
    await openMonth();

    dragTo('Nouvelles suspensions', '2026-12-03');

    const dialog = await screen.findByRole('dialog', { name: 'Déplacer la publication' });
    expect(within(dialog).getByLabelText('Date')).toHaveValue('2026-12-03');
    const time = within(dialog).getByLabelText('Heure');
    expect(time).toHaveValue('09:30');
    expect(time).toHaveAccessibleDescription(/Cette heure est passée\./u);
    await waitFor(() => {
      expect(time).toHaveFocus();
    });
    expect(findPost('Nouvelles suspensions', '2026-12-10')).toBeDefined();
    expect(sent).toEqual([]);

    fireEvent.change(time, { target: { value: '15:00' } });
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Déplacer' }));
    await waitFor(() => {
      expect(getPost('Nouvelles suspensions', '2026-12-03')).toHaveFocus();
    });
    expect(getPost('Nouvelles suspensions', '2026-12-03')).toHaveTextContent('15:00');
  });

  it('turns the month over an arrow, and drops the post there', async () => {
    const { history } = await openMonth();

    lift('Bonne année 2027');
    aimAt(screen.getByRole('button', { name: 'Mois suivant' }));
    await screen.findByRole('heading', { level: 1, name: 'Janvier 2027' });
    aimAt(dayCell('2027-01-08'));
    expect(within(dayCell('2027-01-08')).getByText('16:00')).toBeInTheDocument();
    release();

    expect(getPost('Bonne année 2027', '2027-01-08')).toHaveFocus();
    expect(
      await screen.findByText(/^Publication déplacée au vendredi 8\sjanvier\s2027 à 16\sh\s00\.$/u),
    ).toBeInTheDocument();
    expect(history.location.search).toContain('2027-01');
    act(() => {
      history.back();
    });
    await screen.findByRole('heading', { level: 1, name: 'Décembre 2026' });
  });

  it.each([
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' }), 'Déplacement abandonné.'],
    [
      'a release out of the days',
      () => {
        aimAt(undefined);
        release();
      },
      'Déplacement abandonné.',
    ],
    [
      'a refused day',
      () => {
        aimAt(dayCell('2026-12-28'));
        release();
      },
      '',
    ],
  ])(
    'shows the first month again after %s, without a trace in the history',
    async (_name, giveUp, said) => {
      const { history } = await openMonth();
      const visits = history.length;

      lift('Bonne année 2027');
      aimAt(screen.getByRole('button', { name: 'Mois suivant' }));
      await screen.findByRole('heading', { level: 1, name: 'Janvier 2027' });
      expect(history.location.search).toBe('');
      giveUp();

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Décembre 2026');
      expect(getPost('Bonne année 2027', '2026-12-31')).toHaveFocus();
      expect(announcement()).toBe(said);
      expect(history.length).toBe(visits);
      expect(history.location.search).toBe('');
    },
  );

  it('opens the dialog over the first month after a drop on today, its time passed', async () => {
    const { history } = await openMonth();
    lift('Nouvelles suspensions');
    aimAt(screen.getByRole('button', { name: 'Mois suivant' }));
    await screen.findByRole('heading', { level: 1, name: 'Janvier 2027' });
    aimAt(dayCell('2027-01-08'));
    release();
    await screen.findByText(/^Publication déplacée/u);
    const visits = history.length;

    lift('Nouvelles suspensions');
    aimAt(screen.getByRole('button', { name: 'Mois précédent' }));
    await screen.findByRole('heading', { level: 1, name: 'Décembre 2026' });
    aimAt(dayCell('2026-12-03'));
    release();

    const dialog = await screen.findByRole('dialog', { name: 'Déplacer la publication' });
    expect(within(dialog).getByLabelText('Date')).toHaveValue('2026-12-03');
    expect(findPost('Nouvelles suspensions', '2027-01-08')).toBeDefined();
    expect(history.length).toBe(visits);
  });

  it('never refuses the day of origin, even past', async () => {
    const sent = recordMoves();
    await openMonth();
    vi.setSystemTime(new Date('2026-12-13T09:20:00Z'));

    lift('Nouvelles suspensions');
    aimAt(dayCell('2026-12-18'));
    aimAt(dayCell('2026-12-10'));
    expect(within(dayCell('2026-12-10')).queryByText('Jour passé')).toBeNull();
    expect(dayCell('2026-12-10')).not.toHaveClass(closedDay);
    expect(dayCell('2026-12-11')).toHaveClass(closedDay);
    expect(announcement()).toMatch(/^jeudi 10\sdécembre, place d’origine$/u);
    release();

    expect(announcement()).toBe('Déplacement abandonné.');
    expect(sent).toEqual([]);
  });

  it.each([
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' })],
    [
      'a release out of the days',
      () => {
        aimAt(undefined);
        release();
      },
    ],
    [
      'a release on its own day',
      () => {
        aimAt(dayCell('2026-12-15'));
        release();
      },
    ],
  ])('puts the post back with %s, without a request', async (_name, giveUp) => {
    const sent = recordMoves();
    await openMonth();

    lift('Idées cadeaux de Noël');
    aimAt(dayCell('2026-12-18'));
    giveUp();

    expect(getPost('Idées cadeaux de Noël', '2026-12-15')).toHaveTextContent('Programmée');
    expect(getPost('Idées cadeaux de Noël', '2026-12-15')).toHaveFocus();
    expect(announcement()).toBe('Déplacement abandonné.');
    expect(screen.queryByText(/^Publication déplacée/u)).toBeNull();
    expect(sent).toEqual([]);
  });

  it('says each step once in the live region', async () => {
    await openMonth();
    expect(announcement()).toBe('');

    lift('Portrait de verrier');
    aimAt(dayCell('2026-12-03'));
    expect(announcement()).toMatch(
      /^«\sPortrait de verrier\s»\s: déplacement commencé, depuis jeudi 3\sdécembre à 12\sh\s00\.$/u,
    );
    aimAt(dayCell('2026-12-05'));
    expect(announcement()).toMatch(/^samedi 5\sdécembre, 12\sh\s00$/u);
    aimAt(dayCell('2026-12-02'));
    expect(announcement()).toMatch(/^mercredi 2\sdécembre, jour passé$/u);
    aimAt(undefined);
    expect(announcement()).toBe('');
    aimAt(dayCell('2026-12-03'));
    expect(announcement()).toMatch(/^jeudi 3\sdécembre, place d’origine$/u);
  });

  it('opens the week with a plain click, the grip out of the tab order', async () => {
    const { history } = await openMonth();
    const link = getPost('Idées cadeaux de Noël');
    expect(link.querySelector('[tabindex], button, a')).toBeNull();

    fireEvent.pointerDown(link, { ...PRESSED_MOUSE, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 104, clientY: 100 });
    fireEvent.pointerUp(link, { ...PRESSED_MOUSE, buttons: 0 });
    await userEvent.setup().click(link);

    expect(history.location.search).toContain('vue=semaine');
  });

  it.each([
    ['an admin, a published post', undefined, 'Coulisses de l’atelier', /déjà partie/u],
    [
      'an editor, a post to review',
      openEditorTestSession,
      'Nouvelles suspensions',
      /Seul un administrateur peut changer sa date/u,
    ],
    [
      'an editor under review, an approved post',
      openReviewedEditorTestSession,
      'Portrait de verrier',
      /^Une publication déjà validée ne se déplace pas/u,
    ],
  ])('does not lift the post and says why: %s', async (_name, openSession, title, reason) => {
    await act(async () => {
      await openSession?.();
    });
    await openMonth();

    lift(title);
    release();

    expect(await screen.findByText(reason)).toBeInTheDocument();
    expect(getPost(title)).not.toHaveTextContent('Déplacement');
    expect(announcement()).toBe('');
  });

  it('leaves a viewer the calendar as it was', async () => {
    await act(openViewerTestSession);
    await openMonth();

    lift('Portrait de verrier');
    release();

    expect(getPost('Portrait de verrier')).not.toHaveTextContent('Déplacement');
    expect(
      screen.queryByText(/ne se déplace pas|Seul un administrateur|déplacement commencé/u),
    ).toBeNull();
  });
});
