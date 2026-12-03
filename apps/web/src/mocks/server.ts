import { setupServer } from 'msw/node';

import { handlers } from './handlers';

/**
 * Mocks of the API in the tests, started by `src/test/setup.ts`. A test replaces a handler with
 * `server.use()`; the handlers come back after each test.
 */
export const server = setupServer(...handlers);
