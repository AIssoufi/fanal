import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { TABLET_ONLY_MEDIA } from '../../../styles/media';
import { findAxeViolations } from '../../../test/axe';
import {
  createTestDrag,
  findPostByTitle,
  getDropDayElement,
  getPostByTitle,
  pressSecondFinger,
  readAnnouncement,
} from '../../../test/drag';
import { type MatchMediaMock, mockMatchMedia } from '../../../test/media';
import { renderApp } from '../../../test/router';
import { openTestSession, openViewerTestSession } from '../../../test/session';
import { closedCell } from './TabletMonth/TabletMonth.css';

/** Thursday 3 December 2026, 10:20 in Paris, the time of the boards. */
const NOW = new Date('2026-12-03T09:20:00Z');

/** Route of the move in the mocks. */
const MOVE_ROUTE = apiUrl('/posts/{post_id}/move');

/** Title of the post that the board drags, on Thursday at 18:00. */
const SOUFFLAGE = 'Soufflage en direct';

/** Title of the day of the boards. */
const TODAY_TITLE = 'Aujourd’hui, jeudi 3 décembre';

/** Opens the month of a tablet and waits for a post of the panel. */
async function openMonth({ path = '/calendrier', title = SOUFFLAGE } = {}) {
  const view = await renderApp({ path });
  await waitFor(() => {
    expect(findPostByTitle(title)).toBeDefined();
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

describe('CalendarPage on a tablet, dragging a post of the panel', () => {
  let media: MatchMediaMock | undefined;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
    media = mockMatchMedia([TABLET_ONLY_MEDIA]);
  });

  afterEach(() => {
    media?.restore();
    vi.useRealTimers();
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it.each(['finger', 'mouse'] as const)(
    'shows the compact card above the %s, the target and the place left, as the tablet-drag board',
    async (pointer) => {
      const drag = createTestDrag(pointer);
      await openMonth();

      await drag.lift(getPostByTitle(SOUFFLAGE));
      const card = document.querySelector('[aria-hidden="true"][class*="layer"]');
      expect(card).toHaveTextContent(/^Soufflage en directJeudi 3\sdécembre à 18\sh\s00$/u);
      drag.aimAt(getDropDayElement('2026-12-08'));

      // 64 px above the pointer, and not where the row was taken.
      expect(card?.firstElementChild).toHaveStyle({ transform: 'translate(8px, 136px)' });
      expect(card).toHaveTextContent(/^Soufflage en directMardi 8\sdécembre à 18\sh\s00$/u);
      expect(within(getDropDayElement('2026-12-08')).getByText('18:00')).toBeInTheDocument();
      expect(getDropDayElement('2026-12-02')).toHaveClass(closedCell);
      expect(getDropDayElement('2026-12-03')).not.toHaveClass(closedCell);
      expect(screen.getAllByRole('button', { name: /^Déplacer «/u })).toHaveLength(1);
      expect(readAnnouncement()).toMatch(/^mardi 8\sdécembre, 18\sh\s00$/u);

      drag.aimAt(getDropDayElement('2026-12-02'));
      expect(within(getDropDayElement('2026-12-02')).getByText('Jour passé')).toBeInTheDocument();
      expect(card).toHaveTextContent(/Mercredi 2\sdécembre, jour passé$/u);
      drag.aimAt();
      expect(card).toHaveTextContent(/Jeudi 3\sdécembre à 18\sh\s00$/u);
      drag.release();
      expect(readAnnouncement()).toBe('Déplacement abandonné.');
      expect(getPostByTitle(SOUFFLAGE)).toHaveFocus();
    },
  );

  it.each(['finger', 'mouse'] as const)(
    'moves the post with a %s, keeps its time and the day chosen, then offers « Annuler »',
    async (pointer) => {
      const drag = createTestDrag(pointer);
      const sent = recordMoves();
      const { history } = await openMonth();

      await drag.lift(getPostByTitle(SOUFFLAGE));
      drag.aimAt(getDropDayElement('2026-12-08'));
      drag.release();

      expect(findPostByTitle(SOUFFLAGE)).toBeUndefined();
      expect(getDropDayElement('2026-12-08')).toHaveTextContent('Soufflage en direct');
      expect(screen.getByRole('heading', { level: 2, name: TODAY_TITLE })).toHaveFocus();
      expect(
        await screen.findByText(/^Publication déplacée au mardi 8\sdécembre à 18\sh\s00\.$/u),
      ).toBeInTheDocument();
      expect(sent).toEqual([
        { scheduled_at: '2026-12-08T17:00:00.000Z', seen_scheduled_at: '2026-12-03T17:00:00Z' },
      ]);
      expect(history.location.href).toBe('/calendrier');
      expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);

      await userEvent.setup().click(screen.getByRole('button', { name: 'Annuler' }));
      await waitFor(() => {
        expect(findPostByTitle(SOUFFLAGE)).toBeDefined();
      });
    },
  );

  it('sends to « Déplacer » after a drop on a day of another month', async () => {
    const drag = createTestDrag('finger');
    const sent = recordMoves();
    await openMonth();

    await drag.lift(getPostByTitle(SOUFFLAGE));
    drag.aimAt(getDropDayElement('2027-01-02'));
    expect(within(getDropDayElement('2027-01-02')).getByText('Autre mois')).toBeInTheDocument();
    drag.release();

    expect(
      await screen.findByText(
        /^Ce jour est dans un autre mois\. Touchez «\sDéplacer\s» pour choisir cette date\.$/u,
      ),
    ).toBeInTheDocument();
    expect(getPostByTitle(SOUFFLAGE)).toHaveFocus();
    expect(sent).toEqual([]);
  });

  it('does not turn the month over an arrow', async () => {
    const drag = createTestDrag('finger');
    await openMonth();

    await drag.lift(getPostByTitle(SOUFFLAGE));
    drag.aimAt(screen.getByRole('button', { name: 'Mois suivant' }));
    await new Promise((resolve) => {
      setTimeout(resolve, 700);
    });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Décembre 2026');
    drag.release();
  });

  it('asks for another time after a drop on today once the time has passed', async () => {
    const drag = createTestDrag('finger');
    const title = 'Nouvelles suspensions';
    const sent = recordMoves();
    await openMonth({ path: '/calendrier?jour=2026-12-10', title });

    await drag.lift(getPostByTitle(title));
    drag.aimAt(getDropDayElement('2026-12-03'));
    drag.release();

    const dialog = await screen.findByRole('dialog', { name: 'Déplacer la publication' });
    expect(within(dialog).getByLabelText('Date')).toHaveValue('2026-12-03');
    expect(within(dialog).getByLabelText('Heure')).toHaveAccessibleDescription(
      /Cette heure est passée\./u,
    );
    expect(sent).toEqual([]);
  });

  it.each([
    ['a second finger', pressSecondFinger],
    ['a call', () => fireEvent.blur(window)],
  ])('puts the post back when %s interrupts', async (_name, interrupt) => {
    const drag = createTestDrag('finger');
    const sent = recordMoves();
    await openMonth();

    await drag.lift(getPostByTitle(SOUFFLAGE));
    drag.aimAt(getDropDayElement('2026-12-08'));
    interrupt();
    drag.release();

    expect(getPostByTitle(SOUFFLAGE)).toHaveTextContent('18:00');
    expect(getPostByTitle(SOUFFLAGE)).toHaveFocus();
    expect(readAnnouncement()).toBe('Déplacement abandonné.');
    expect(sent).toEqual([]);
  });

  it('puts the post back with the focus when the save fails, and offers to try again', async () => {
    server.use(http.post(MOVE_ROUTE, () => HttpResponse.json({}, { status: 500 }), { once: true }));
    const drag = createTestDrag('finger');
    await openMonth();

    await drag.lift(getPostByTitle(SOUFFLAGE));
    drag.aimAt(getDropDayElement('2026-12-08'));
    drag.release();

    expect(await screen.findByText('Impossible de déplacer la publication.')).toBeInTheDocument();
    expect(getPostByTitle(SOUFFLAGE)).toHaveFocus();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(/^Publication déplacée au mardi 8/u)).toBeInTheDocument();
  });

  it('leaves the lines of the days out of the drag', async () => {
    await openMonth();

    const month = screen.getByRole('region', { name: 'Calendrier du mois' });

    expect(month).toHaveTextContent('Soufflage en direct');
    expect(month.querySelectorAll('[data-post-id]')).toHaveLength(0);
  });

  it('leaves a viewer the panel as it was', async () => {
    await openViewerTestSession();
    await openMonth();
    const { classList } = getPostByTitle(SOUFFLAGE);

    await expect(createTestDrag('finger').lift(getPostByTitle(SOUFFLAGE))).rejects.toThrow();

    expect([...classList].some((name) => name.includes('touchHold'))).toBe(false);
    expect(screen.queryByRole('status')?.textContent ?? '').toBe('');
  });
});
