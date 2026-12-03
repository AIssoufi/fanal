import '@testing-library/jest-dom/vitest';
import { onlineManager } from '@tanstack/react-query';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';

import { sessionStore } from '../api/session/store';
import { resetMockAuth } from '../mocks/auth/state';
import { server } from '../mocks/server';

// Every request of a test meets the mocks of the API; one that no handler answers fails the
// test, so that no test reaches a real network.
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

// Tests import the Vitest helpers explicitly (no globals), so Testing Library cannot register
// its automatic cleanup: unmount the rendered trees after each test here. Then the handlers
// replaced by the test come back, the network state of TanStack Query, shared by the whole
// file, is online again, and nobody is signed in, neither in the app nor in the mocks.
afterEach(() => {
  cleanup();
  server.resetHandlers();
  onlineManager.setOnline(true);
  sessionStore.getState().closeSession();
  resetMockAuth();
});

afterAll(() => {
  server.close();
});
