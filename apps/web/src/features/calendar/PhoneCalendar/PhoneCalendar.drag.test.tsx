import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { PHONE_MEDIA } from '../../../styles/media';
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
import { openTestSession } from '../../../test/session';
import { heldHeader } from './PhoneCalendar.css';
import { closedDay, refusedDay, targetDay } from './WeekStrip/WeekStrip.css';

/** Thursday 3 December 2026, 10:20 in Paris, the time of the boards. */
const NOW = new Date('2026-12-03T09:20:00Z');

/** Route of the move in the mocks. */
const MOVE_ROUTE = apiUrl('/posts/{post_id}/move');

/** Title of the post that the board drags, on Thursday at noon. */
const PORTRAIT = 'Portrait de verrier';

/** Opens the calendar of a phone and waits for a post of the day. */
async function openDay({ path = '/calendrier', title = PORTRAIT } = {}) {
  const view = await renderApp({ path });
  await waitFor(() => {
    expect(findPostByTitle(title)).toBeDefined();
  });
  return view;
}

describe('PhoneCalendar, dragging a post', () => {
  const drag = createTestDrag('finger');
  let media: MatchMediaMock | undefined;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
    media = mockMatchMedia([PHONE_MEDIA]);
  });

  afterEach(() => {
    media?.restore();
    vi.useRealTimers();
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it.each(['finger', 'mouse'] as const)(
    'keeps the week on screen under a %s, and shows the target and the days not proposed',
    async (pointer) => {
      const drag = createTestDrag(pointer);
      await openDay();
      const header = screen.getByRole('heading', { level: 1 }).closest('header');
      expect(header).not.toHaveClass(heldHeader);

      await drag.lift(getPostByTitle(PORTRAIT));
      expect(header).toHaveClass(heldHeader);
      drag.aimAt(getDropDayElement('2026-12-05'));

      expect(getDropDayElement('2026-12-05')).toHaveClass(targetDay);
      expect(getDropDayElement('2026-12-02')).toHaveClass(closedDay);
      expect(getDropDayElement('2026-12-03')).not.toHaveClass(closedDay);
      expect(screen.getByText(/^Samedi 5\sdécembre à 12\sh\s00$/u)).toBeInTheDocument();
      expect(readAnnouncement()).toMatch(/^samedi 5\sdécembre, 12\sh\s00$/u);
      drag.aimAt(getDropDayElement('2026-11-30'));
      expect(getDropDayElement('2026-11-30')).toHaveClass(refusedDay);
      expect(screen.getByText(/^Lundi 30\snovembre, jour passé$/u)).toBeInTheDocument();
      drag.release();

      expect(
        await screen.findByText('Ce jour est passé. Choisissez aujourd’hui ou un jour à venir.'),
      ).toBeInTheDocument();
      expect(header).not.toHaveClass(heldHeader);
      expect(getPostByTitle(PORTRAIT)).toHaveFocus();
    },
  );

  it('moves the post, keeps its time and the day chosen, then offers « Annuler »', async () => {
    const { history } = await openDay();

    await drag.lift(getPostByTitle(PORTRAIT));
    drag.aimAt(getDropDayElement('2026-12-05'));
    drag.release();

    expect(findPostByTitle(PORTRAIT)).toBeUndefined();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Aujourd’hui, jeudi 3 décembre' }),
    ).toHaveFocus();
    expect(
      await screen.findByText(/^Publication déplacée au samedi 5\sdécembre à 12\sh\s00\.$/u),
    ).toBeInTheDocument();
    expect(history.location.href).toBe('/calendrier');
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Annuler' }));
    await waitFor(() => {
      expect(findPostByTitle(PORTRAIT)).toBeDefined();
    });
  });

  it('takes a day of the week in another month', async () => {
    await openDay({ path: '/calendrier?jour=2026-12-31', title: 'Bonne année 2027' });

    await drag.lift(getPostByTitle('Bonne année 2027'));
    drag.aimAt(getDropDayElement('2027-01-02'));

    expect(getDropDayElement('2027-01-02')).toHaveClass(targetDay);
    drag.release();
    expect(await screen.findByText(/^Publication déplacée au samedi 2\sjanvier/u)).toBeVisible();
  });

  it('opens the panel on today once the time of the post has passed', async () => {
    vi.setSystemTime(new Date('2026-12-11T20:00:00Z'));
    // The first session has expired since.
    openTestSession();
    const title = 'Montage d’une suspension';
    await openDay({ path: '/calendrier?jour=2026-12-12', title });

    await drag.lift(getPostByTitle(title));
    drag.aimAt(getDropDayElement('2026-12-11'));
    drag.release();

    const panel = await screen.findByRole('dialog', { name: 'Déplacer la publication' });
    expect(within(panel).getByLabelText('Date')).toHaveValue('2026-12-11');
    expect(within(panel).getByLabelText('Heure')).toHaveAccessibleDescription(
      /Cette heure est passée\./u,
    );
  });

  it('puts the post back when a second finger interrupts', async () => {
    await openDay();

    await drag.lift(getPostByTitle(PORTRAIT));
    drag.aimAt(getDropDayElement('2026-12-05'));
    pressSecondFinger();
    drag.release();

    expect(getPostByTitle(PORTRAIT)).toHaveFocus();
    expect(readAnnouncement()).toBe('Déplacement abandonné.');
  });

  it('puts the post back with the focus when the save fails', async () => {
    server.use(http.post(MOVE_ROUTE, () => HttpResponse.error(), { once: true }));
    await openDay();

    await drag.lift(getPostByTitle(PORTRAIT));
    drag.aimAt(getDropDayElement('2026-12-05'));
    drag.release();

    expect(await screen.findByText('Impossible de déplacer la publication.')).toBeInTheDocument();
    expect(getPostByTitle(PORTRAIT)).toHaveFocus();
  });

  it('has no drag in the list of the week', async () => {
    await renderApp({ path: '/calendrier?vue=semaine' });

    expect(await screen.findAllByRole('button', { name: /^Déplacer «/u })).not.toHaveLength(0);
    expect(document.querySelectorAll('[data-drop-day]')).toHaveLength(0);
  });
});
