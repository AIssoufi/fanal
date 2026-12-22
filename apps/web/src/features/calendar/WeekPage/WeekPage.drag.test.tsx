import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { toMockPost } from '../../../mocks/posts/utils';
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
import { getSlotTop } from '../utils/weekDrag';
import { targetDay } from './WeekGrid/WeekGrid.css';
import { selectedEvent } from './WeekGrid/WeekGridEvents/WeekGridEvents.css';

/** Thursday 3 December 2026, 10:20 in Paris, the time of the boards. */
const NOW = new Date('2026-12-03T09:20:00Z');

/** The week of the boards. */
const WEEK_PATH = '/calendrier?vue=semaine';

/** Route of the move in the mocks. */
const MOVE_ROUTE = apiUrl('/posts/{post_id}/move');

/** A mouse whose primary button is down. */
const PRESSED_MOUSE = { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 };

/** Where a post is pressed, which is the top of its card too. */
const PRESS_Y = 100;

/** Top of the hours in the window. */
const HOURS_TOP = 200;

/** Space between a slot and the top of a card at its time. */
const CARD_OFFSET = 2;

/** Title of the post that the board drags, on Thursday at 18:00. */
const SOUFFLAGE = 'Soufflage en direct';

/** Title of the post detailed first, on Thursday at noon. */
const PORTRAIT = 'Portrait de verrier';

/** A place of the week. */
interface Place {
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** Its row; its hours by default. */
  row?: 'before' | 'hours' | 'after';
  /** The time, `HH:MM`, in the hours. */
  time?: string;
}

/** Finds a row of a day. */
function rowOf({ date, row = 'hours' }: Place): HTMLElement {
  const cell = document.querySelector<HTMLElement>(
    `[data-drop-day="${date}"][data-drop-row="${row}"]`,
  );
  if (!cell) {
    throw new Error(`No ${row} on ${date}.`);
  }
  return cell;
}

/** Finds the button of a post by its title, in the whole week or in a row of a day. */
function findPost(title: string, place?: Place): HTMLElement | undefined {
  const root = place ? rowOf(place) : document.body;
  return [...root.querySelectorAll<HTMLElement>('[data-post-id]')].find((post) =>
    post.textContent.includes(title),
  );
}

/** Finds the button of a post, or fails. */
function getPost(title: string, place?: Place): HTMLElement {
  const post = findPost(title, place);
  if (!post) {
    throw new Error(`No post ${title}.`);
  }
  return post;
}

/** Holds a post, without any target yet. */
function lift(title: string): void {
  document.elementsFromPoint = () => [];
  fireEvent.pointerDown(getPost(title), { ...PRESSED_MOUSE, clientX: 100, clientY: PRESS_Y });
  fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 110, clientY: PRESS_Y });
}

/** Last height of the pointer. */
let pointerY = PRESS_Y;

/** Title of a post out of the quarters of an hour, on Friday at 09:20. */
const MATINALE = 'Matinale';

/** Moves the card held away from its place, in pixels, over the hours of its day. */
function moveCardBy({ date, distance }: { date: string; distance: number }): void {
  pointerY = PRESS_Y + distance;
  aimAtElement(rowOf({ date }));
}

/** Moves the post held over an element, or out of every target. */
function aimAtElement(element: Element | undefined): void {
  document.elementsFromPoint = () => (element ? [element] : []);
  fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 200, clientY: pointerY });
}

/** Moves the top of the card held to a time of a day, or over a row out of the hours. */
function aimAt(place: Place): void {
  const { time } = place;
  pointerY = time === undefined ? PRESS_Y : HOURS_TOP + getSlotTop(time) + CARD_OFFSET;
  aimAtElement(rowOf(place));
}

/** Releases the post held, with the click that the browser sends after. */
function release(): void {
  fireEvent.pointerUp(window, { ...PRESSED_MOUSE, buttons: 0, clientX: 200, clientY: pointerY });
  fireEvent.click(document.body);
}

/** Drags a post to a place. */
function dragTo(title: string, place: Place): void {
  lift(title);
  aimAt(place);
  release();
}

/** Reads the live region of the drag. */
function announcement(): string | null | undefined {
  return document.querySelector('p[aria-live="polite"]')?.textContent;
}

/** Finds the detail of a post. */
async function findDetail(title: string): Promise<HTMLElement> {
  return screen.findByRole('complementary', { name: title });
}

/** Opens the week and waits for its detail. */
async function openWeek(path = WEEK_PATH) {
  const view = await renderApp({ path });
  await waitFor(() => {
    expect(findPost(SOUFFLAGE)).toBeDefined();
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

/** Adds a post at 21:45 on Saturday 5 December to the week, so that « Après 19 h » shows. */
function serveEvening(): void {
  const items = MOCK_POST_SEEDS.filter(({ title }) =>
    [SOUFFLAGE, PORTRAIT].includes(title ?? ''),
  ).map((seed) => toMockPost({ seed, now: NOW.getTime() }));
  const [first] = items;
  if (!first) {
    throw new Error('No post.');
  }
  const evening = {
    ...first,
    id: '3f0a1b2c-0099-4d5e-9f60-718293a4b5c6',
    title: 'Nocturne',
    scheduled_at: '2026-12-05T20:45:00Z',
  };
  server.use(
    http.get(apiUrl('/calendar'), () => HttpResponse.json({ items: [...items, evening] })),
  );
}

/** Adds a post at 09:20 on Friday 4 December to the week, its card pressed at its place. */
function serveMorning(): void {
  const items = MOCK_POST_SEEDS.filter(({ title }) => title === SOUFFLAGE).map((seed) =>
    toMockPost({ seed, now: NOW.getTime() }),
  );
  const [first] = items;
  if (!first) {
    throw new Error('No post.');
  }
  const morning = {
    ...first,
    id: '3f0a1b2c-0098-4d5e-9f60-718293a4b5c6',
    title: MATINALE,
    scheduled_at: '2026-12-04T08:20:00Z',
  };
  server.use(
    http.get(apiUrl('/calendar'), () => HttpResponse.json({ items: [...items, morning] })),
  );
  const hoursTop = PRESS_Y - CARD_OFFSET - getSlotTop('09:20');
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function read(
    this: HTMLElement,
  ) {
    const isHours = this.dataset.dropRow === 'hours';
    return new DOMRect(0, isHours ? hoursTop : PRESS_Y, 98, isHours ? 672 : 52);
  });
}

/**
 * Gives the window a size, the reason of a refusal that of the boards, and the card held the place
 * where the drag moves it, which jsdom does not lay out.
 */
function layOutWindow({ width, height }: { width: number; height: number }): void {
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(width);
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(height);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(109);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(24);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function read(
    this: HTMLElement,
  ) {
    if (this.dataset.dropRow === 'hours') {
      return new DOMRect(0, HOURS_TOP, 100, 672);
    }
    // jsdom leaves a height of zero out: `translate(100px)`.
    const [x = 0, y = 0] = (this.style.transform.match(/-?[\d.]+/gu) ?? []).map(Number);
    return new DOMRect(x, PRESS_Y + y, 98, 52);
  });
}

/** Turns to the week after with the post held. */
async function turnToNextWeek(): Promise<void> {
  aimAtElement(screen.getByRole('button', { name: 'Semaine suivante' }));
  await screen.findByRole('heading', { level: 1, name: 'Semaine du 7 décembre' });
}

describe('WeekPage, dragging a post', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function read(
      this: HTMLElement,
    ) {
      const isHours = this.dataset.dropRow === 'hours';
      return isHours ? new DOMRect(0, HOURS_TOP, 100, 672) : new DOMRect(0, PRESS_Y, 98, 52);
    });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('shows the time aimed at on the card and in the hours, the slot and the place left', async () => {
    await openWeek();

    lift(SOUFFLAGE);
    expect(getPost(SOUFFLAGE)).toHaveTextContent('18:00');
    aimAt({ date: '2026-12-04', time: '14:45' });

    const day = rowOf({ date: '2026-12-04' });
    expect(day.closest('li')).toHaveClass(targetDay);
    expect(day.querySelector('span[aria-hidden="true"]')).toHaveStyle({ top: '380px' });
    // The card, then the chip.
    expect(screen.getAllByText(/^14:45/u)).toHaveLength(2);
    aimAt({ date: '2026-12-04', time: '15:00' });
    expect(screen.queryByText(/^14:45/u)).toBeNull();
    expect(screen.getAllByText(/^15:00/u)).toHaveLength(3);
  });

  it('moves the post at once to another day and time, then offers « Annuler »', async () => {
    const sent = recordMoves();
    await openWeek();
    await findDetail(PORTRAIT);

    dragTo(SOUFFLAGE, { date: '2026-12-04', time: '14:45' });

    expect(getPost(SOUFFLAGE, { date: '2026-12-04' })).toHaveTextContent('14:45');
    expect(getPost(SOUFFLAGE)).toHaveFocus();
    expect(
      await screen.findByText(/^Publication déplacée au vendredi 4\sdécembre à 14\sh\s45\.$/u),
    ).toBeInTheDocument();
    expect(sent).toEqual([
      { scheduled_at: '2026-12-04T13:45:00.000Z', seen_scheduled_at: '2026-12-03T17:00:00Z' },
    ]);
    expect(announcement()).toBe('');
    expect(await findDetail(PORTRAIT)).toBeInTheDocument();
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Annuler' }));
    expect(await screen.findByText(/^Déplacement annulé/u)).toBeInTheDocument();
    expect(getPost(SOUFFLAGE, { date: '2026-12-03' })).toHaveTextContent('18:00');
  });

  it('keeps the detail of the post moved, at its new date', async () => {
    await openWeek();
    await findDetail(PORTRAIT);

    dragTo(PORTRAIT, { date: '2026-12-05', time: '16:30' });

    const detail = await findDetail(PORTRAIT);
    expect(within(detail).getByText('Samedi 5 décembre à 16 h 30')).toBeInTheDocument();
    await screen.findByText(/^Publication déplacée/u);
    expect(await findDetail(PORTRAIT)).toHaveTextContent('16 h 30');
  });

  it('keeps the detail of another post when the one moved becomes the next to go out', async () => {
    await openWeek();
    await findDetail(PORTRAIT);

    dragTo(SOUFFLAGE, { date: '2026-12-03', time: '11:00' });

    expect(getPost(SOUFFLAGE)).toHaveTextContent('11:00');
    expect(await findDetail(PORTRAIT)).toBeInTheDocument();
  });

  it('takes a post on a slot already taken, side by side', async () => {
    await openWeek();

    dragTo(SOUFFLAGE, { date: '2026-12-05', time: '10:00' });

    expect(await screen.findByText(/^Publication déplacée au samedi 5/u)).toBeInTheDocument();
    expect(getPost(SOUFFLAGE).parentElement?.style.width).toContain('33.3333%');
  });

  it('refuses a slot that has passed and says why, without a request', async () => {
    const sent = recordMoves();
    await openWeek();

    lift(SOUFFLAGE);
    aimAt({ date: '2026-12-03', time: '10:15' });
    expect(screen.getByText('Heure passée')).toBeInTheDocument();
    expect(announcement()).toMatch(/^jeudi 3\sdécembre, heure passée$/u);
    release();

    expect(
      await screen.findByText('Cette heure est passée. Choisissez une date et une heure à venir.'),
    ).toBeInTheDocument();
    expect(getPost(SOUFFLAGE, { date: '2026-12-03' })).toHaveFocus();
    expect(sent).toEqual([]);
  });

  it('keeps the reason of a refusal in the window, below the card or above it', async () => {
    layOutWindow({ width: 1440, height: 870 });
    await openWeek();

    lift(SOUFFLAGE);
    aimAt({ date: '2026-12-02', time: '10:15' });
    const reason = screen.getByText('Heure passée');
    expect(reason).toHaveStyle({ transform: 'translate(0px, 56px)' });

    aimAt({ date: '2026-12-02', time: '18:30' });
    expect(reason).toHaveStyle({ transform: 'translate(0px, -28px)' });

    aimAt({ date: '2026-12-02', time: '10:15' });
    expect(reason).toHaveStyle({ transform: 'translate(0px, 56px)' });
  });

  it('keeps the reason of a refusal away from the right edge, on a past row too', async () => {
    serveEvening();
    layOutWindow({ width: 200, height: 870 });
    await openWeek();

    lift(SOUFFLAGE);
    aimAt({ date: '2026-12-02', row: 'after' });

    expect(screen.getByText('Heure passée')).toHaveStyle({ transform: 'translate(-17px, 56px)' });
  });

  it('places the reason of a refusal that a scroll brings under a still pointer', async () => {
    layOutWindow({ width: 1440, height: 870 });
    await openWeek();

    lift(SOUFFLAGE);
    aimAt({ date: '2026-12-04', time: '18:30' });
    expect(screen.queryByText('Heure passée')).toBeNull();
    document.elementsFromPoint = () => [rowOf({ date: '2026-12-02' })];
    fireEvent.scroll(window);

    expect(screen.getByText('Heure passée')).toHaveStyle({ transform: 'translate(0px, -28px)' });
  });

  it('holds a post with a long press, the date and the time aimed at on its card', async () => {
    const finger = { ...PRESSED_MOUSE, pointerId: 5, pointerType: 'touch', isPrimary: true };
    const sent = recordMoves();
    await openWeek();
    document.elementsFromPoint = () => [rowOf({ date: '2026-12-04' })];

    fireEvent.pointerDown(getPost(SOUFFLAGE), { ...finger, clientX: 100, clientY: PRESS_Y });
    await waitFor(() => {
      expect(announcement()).toContain('déplacement commencé');
    });
    const y = HOURS_TOP + getSlotTop('14:45') + CARD_OFFSET;
    fireEvent.pointerMove(window, { ...finger, clientX: 200, clientY: y });
    expect(screen.getByText(/^Vendredi 4\sdécembre à 14\sh\s45$/u)).toBeInTheDocument();
    fireEvent.pointerUp(window, { ...finger, buttons: 0, clientX: 200, clientY: y });

    expect(
      await screen.findByText(/^Publication déplacée au vendredi 4\sdécembre à 14\sh\s45\.$/u),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(1);
  });

  it('has no row out of the hours to drop on when the week shows none', async () => {
    await openWeek();

    lift(SOUFFLAGE);

    expect(document.querySelector('[data-drop-row="after"]')).toBeNull();
    expect(document.querySelector('[data-drop-row="before"]')).toBeNull();
  });

  it('asks for the time after a drop on « Après 19 h », without an error', async () => {
    serveEvening();
    const sent = recordMoves();
    await openWeek();

    lift(SOUFFLAGE);
    aimAt({ date: '2026-12-04', row: 'after' });
    expect(announcement()).toMatch(/^vendredi 4\sdécembre, après 19\sh$/u);
    release();

    const dialog = await screen.findByRole('dialog', { name: 'Déplacer la publication' });
    expect(within(dialog).getByLabelText('Date')).toHaveValue('2026-12-04');
    const time = within(dialog).getByLabelText('Heure');
    expect(time).toHaveValue('18:00');
    expect(within(dialog).queryByText(/^Cette heure est passée/u)).toBeNull();
    await waitFor(() => {
      expect(time).toHaveFocus();
    });
    expect(getPost(SOUFFLAGE, { date: '2026-12-03' })).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  it('refuses a row out of the hours of a past day', async () => {
    serveEvening();
    await openWeek();

    dragTo(SOUFFLAGE, { date: '2026-12-02', row: 'after' });

    expect(await screen.findByText(/^Cette heure est passée/u)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('gives a post out of a row the time of its slot, the row staying until the drop', async () => {
    serveEvening();
    const sent = recordMoves();
    await openWeek();

    lift('Nocturne');
    aimAt({ date: '2026-12-05', time: '19:00' });
    expect(document.querySelectorAll('[data-drop-row="after"]')).toHaveLength(7);
    release();

    await waitFor(() => {
      expect(sent).toMatchObject([{ scheduled_at: '2026-12-05T18:00:00.000Z' }]);
    });
  });

  it('turns the week over an arrow, and drops the post there with its detail', async () => {
    const { history } = await openWeek();
    await findDetail(PORTRAIT);

    lift(PORTRAIT);
    await turnToNextWeek();
    aimAt({ date: '2026-12-09', time: '09:15' });
    release();

    expect(getPost(PORTRAIT, { date: '2026-12-09' })).toHaveTextContent('09:15');
    expect(await screen.findByText(/^Publication déplacée au mercredi 9/u)).toBeInTheDocument();
    expect(await findDetail(PORTRAIT)).toHaveTextContent('09 h 15');
    expect(history.location.search).toContain('jour=2026-12-07');
    act(() => {
      history.back();
    });
    await screen.findByRole('heading', { level: 1, name: 'Semaine du 30 novembre' });
  });

  it.each([
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' }), 'Déplacement abandonné.'],
    [
      'a release out of the week',
      () => {
        aimAtElement(undefined);
        release();
      },
      'Déplacement abandonné.',
    ],
  ])('shows the first week and its detail again after %s', async (_name, giveUp, said) => {
    const { history } = await openWeek();
    await findDetail(PORTRAIT);
    const visits = history.length;

    lift(SOUFFLAGE);
    await turnToNextWeek();
    giveUp();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Semaine du 30 novembre');
    expect(await findDetail(PORTRAIT)).toBeInTheDocument();
    expect(getPost(SOUFFLAGE)).toHaveFocus();
    expect(announcement()).toBe(said);
    expect(history.length).toBe(visits);
  });

  it('opens the dialog over the first week and its detail after a turned week', async () => {
    serveEvening();
    const { history } = await openWeek();
    await findDetail(PORTRAIT);
    const visits = history.length;

    lift(SOUFFLAGE);
    await turnToNextWeek();
    aimAtElement(screen.getByRole('button', { name: 'Semaine précédente' }));
    await screen.findByRole('heading', { level: 1, name: 'Semaine du 30 novembre' });
    aimAt({ date: '2026-12-04', row: 'after' });
    release();

    const dialog = await screen.findByRole('dialog', { name: 'Déplacer la publication' });
    expect(within(dialog).getByLabelText('Date')).toHaveValue('2026-12-04');
    expect(document.querySelector('h1')).toHaveTextContent('Semaine du 30 novembre');
    expect(document.querySelector('aside')).toHaveTextContent(PORTRAIT);
    expect(history.length).toBe(visits);
  });

  it.each([
    ['the server fails', () => HttpResponse.json({}, { status: 500 })],
    ['the network is down', () => HttpResponse.error()],
  ])('puts the post back when %s, and « Réessayer » plays the move again', async (_name, fail) => {
    server.use(http.post(MOVE_ROUTE, fail, { once: true }));
    await openWeek();

    dragTo(SOUFFLAGE, { date: '2026-12-04', time: '14:45' });

    expect(await screen.findByText('Impossible de déplacer la publication.')).toBeInTheDocument();
    expect(getPost(SOUFFLAGE, { date: '2026-12-03' })).toHaveFocus();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(/^Publication déplacée au vendredi 4/u)).toBeInTheDocument();
    expect(findPost(SOUFFLAGE, { date: '2026-12-04' })).toBeDefined();
  });

  it.each([
    ['post-changed', /^Cette publication a changé entre-temps/u],
    ['post-already-sent', /^Trop tard pour déplacer/u],
  ])('puts the post back when the API answers %s', async (code, message) => {
    server.use(
      http.post(MOVE_ROUTE, () =>
        HttpResponse.json(
          { type: `https://fanal.issoufi.fr/problems/${code}`, status: 409 },
          { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    await openWeek();

    dragTo(SOUFFLAGE, { date: '2026-12-04', time: '14:45' });

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(findPost(SOUFFLAGE, { date: '2026-12-03' })).toBeDefined();
  });

  it('says « Enregistrement… » once saving lasts, and does not lift the post meanwhile', async () => {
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
    await openWeek();

    dragTo(SOUFFLAGE, { date: '2026-12-04', time: '14:45' });
    await waitFor(() => {
      expect(getPost(SOUFFLAGE)).toHaveTextContent('Enregistrement…');
    });
    lift(SOUFFLAGE);
    expect(announcement()).toBe('');
    release();
    letGo();

    expect(await screen.findByText(/^Publication déplacée/u)).toBeInTheDocument();
  });

  it('gives up on the place of origin, and says each step once', async () => {
    const sent = recordMoves();
    await openWeek();

    lift(PORTRAIT);
    aimAt({ date: '2026-12-03', time: '12:00' });
    expect(announcement()).toMatch(/déplacement commencé, depuis jeudi 3\sdécembre à 12\sh\s00/u);
    expect(getPost(PORTRAIT).querySelector(`.${selectedEvent}`)).toBeNull();
    aimAt({ date: '2026-12-04', time: '12:15' });
    expect(announcement()).toMatch(/^vendredi 4\sdécembre, 12\sh\s15$/u);
    aimAt({ date: '2026-12-03', time: '12:00' });
    expect(announcement()).toMatch(/^jeudi 3\sdécembre, place d’origine$/u);
    release();

    expect(announcement()).toBe('Déplacement abandonné.');
    expect(sent).toEqual([]);
  });

  it.each([-6, 6])('keeps a post of 09:20 at its place, %i px away', async (distance) => {
    serveMorning();
    const sent = recordMoves();
    await openWeek();

    lift(MATINALE);
    moveCardBy({ date: '2026-12-04', distance: 40 });
    expect(announcement()).toMatch(/^vendredi 4\sdécembre, 10\sh\s00$/u);
    moveCardBy({ date: '2026-12-04', distance });
    expect(announcement()).toMatch(/^vendredi 4\sdécembre, place d’origine$/u);
    release();

    expect(announcement()).toBe('Déplacement abandonné.');
    expect(sent).toEqual([]);
  });

  it.each([
    [-7, '2026-12-04T08:15:00Z'],
    [7, '2026-12-04T08:30:00Z'],
  ])('moves a post of 09:20 to the nearest step, %i px away', async (distance, scheduledAt) => {
    serveMorning();
    const sent = recordMoves();
    await openWeek();

    lift(MATINALE);
    moveCardBy({ date: '2026-12-04', distance });
    release();

    await waitFor(() => {
      expect(sent).toHaveLength(1);
    });
    const [move] = sent as { scheduled_at: string }[];
    expect(new Date(move?.scheduled_at ?? '')).toEqual(new Date(scheduledAt));
  });

  it('details a post with a plain click', async () => {
    await openWeek();
    const post = getPost(SOUFFLAGE);

    fireEvent.pointerDown(post, { ...PRESSED_MOUSE, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { ...PRESSED_MOUSE, clientX: 104, clientY: 100 });
    fireEvent.pointerUp(post, { ...PRESSED_MOUSE, buttons: 0 });
    await userEvent.setup().click(post);

    expect(await findDetail(SOUFFLAGE)).toBeInTheDocument();
  });

  it.each([
    ['an admin, a published post', undefined, 'Coulisses de l’atelier', /déjà partie/u],
    [
      'an editor under review, an approved post',
      openReviewedEditorTestSession,
      PORTRAIT,
      /^Une publication déjà validée ne se déplace pas/u,
    ],
  ])('does not lift the post and says why: %s', async (_name, openSession, title, reason) => {
    await act(async () => {
      await openSession?.();
    });
    await openWeek();
    lift(title);
    release();

    const toasts = await screen.findAllByText(reason);
    expect(toasts.length).toBeGreaterThan(0);
    expect(announcement()).toBe('');
  });

  it('lets an editor drag, and leaves a viewer the week as it was', async () => {
    await act(async () => {
      await openEditorTestSession();
    });
    const { unmount } = await openWeek();
    lift(SOUFFLAGE);
    expect(announcement()).toMatch(/déplacement commencé/u);
    release();
    unmount();

    await act(openViewerTestSession);
    await openWeek();
    lift(SOUFFLAGE);
    expect(announcement()).toBe('');
    release();
  });
});
