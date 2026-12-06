import { network } from 'virtual:msw';

import { handlers } from './handlers';
import { isApiRequestFrame } from './utils';

/**
 * Starts the mocks of the API in the browser, through the service worker that the MSW plugin of
 * Vite serves in development and writes next to a build that imports this module. A request to
 * the API that no mock answers goes to the real API, with a warning in the console; the other
 * requests, such as the pages of the dev server, go through silently. Load this module only in
 * development or in a build of the `mocks` mode (`src/main.tsx`), so that a production build
 * holds neither the mocks nor the worker.
 */
export async function startApiMocks(): Promise<void> {
  network.configure({
    handlers,
    onUnhandledFrame: ({ frame, defaults }) => {
      if (isApiRequestFrame(frame.data)) {
        defaults.warn();
      }
    },
  });
  await network.enable();
}
