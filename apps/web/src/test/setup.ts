import '@testing-library/jest-dom/vitest';
import { onlineManager } from '@tanstack/react-query';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';

import { sessionStore } from '../api/session/store';
import { deletionResultStore } from '../features/auth/store/deletionResultStore';
import { composeDraftStore } from '../features/compose/store/composeDraftStore';
import { resetMockAccounts } from '../mocks/accounts/state';
import { resetMockAuth } from '../mocks/auth/state';
import { resetMockMedia } from '../mocks/media/state';
import { resetMockPosts } from '../mocks/posts/state';
import { resetMockReviews } from '../mocks/reviews/state';
import { resetMockTeam } from '../mocks/team/state';
import { server } from '../mocks/server';
import { settleTestQueryClients } from './query';

// Every request of a test meets the mocks of the API; one that no handler answers fails the
// test, so that no test reaches a real network.
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

// Tests import the Vitest helpers explicitly (no globals), so Testing Library cannot register
// its automatic cleanup: unmount the rendered trees after each test here. The reads and changes
// that the test left on their way then get their answers from its own mocks, before anything is
// reset: one still on its way would meet the next test's session and mocks (issue #198). Then
// the handlers replaced by the test come back, the network state of TanStack Query, shared by
// the whole file, is online again, nobody is signed in, neither in the app nor in the mocks, no
// draft is in progress in the editor, and no deleted account is left to announce.
afterEach(async () => {
  cleanup();
  await settleTestQueryClients();
  server.resetHandlers();
  onlineManager.setOnline(true);
  sessionStore.getState().closeSession();
  composeDraftStore.getState().clearDraft();
  deletionResultStore.getState().dismiss();
  sessionStorage.clear();
  resetMockAuth();
  resetMockPosts();
  resetMockReviews();
  resetMockMedia();
  resetMockTeam();
  resetMockAccounts();
});

afterAll(() => {
  server.close();
});

// jsdom has no modal dialogs, which the session expired dialog opens. As in the tests of
// @fanal/ui, open and close them through the `open` attribute, and fire the `close` event, as
// browsers do; the focus trap and the backdrop are left to real browsers.
if (!Object.hasOwn(HTMLDialogElement.prototype, 'showModal')) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) {
      return;
    }
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

// jsdom lays nothing out and has no `scrollIntoView`: bringing an element into view moves nothing,
// and a test that cares spies on it.
if (!Object.hasOwn(Element.prototype, 'scrollIntoView')) {
  Element.prototype.scrollIntoView = () => undefined;
}
