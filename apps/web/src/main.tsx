import '@fanal/tokens/fonts';
import '@fanal/ui/global.css';

import { lightTheme } from '@fanal/tokens';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { logApiHealth } from './api/health';
import { App } from './App/App';
import { areApiMocksOn } from './mocks/utils';
import { startErrorTracking } from './monitoring/errorTracking';
import { getErrorTrackingEnvironment } from './monitoring/utils';

/** Id of the element of `index.html` that hosts the React tree. */
const ROOT_ELEMENT_ID = 'root';

/**
 * Starts the mocks of the API in development, unless `VITE_API_MOCKS` is `off`. The literal
 * `import.meta.env.DEV` lets the production build drop the mocks and their service worker. When
 * they fail to start, the app still opens and calls the real API.
 */
async function startDevelopmentMocks(): Promise<void> {
  const shouldMockApi = import.meta.env.DEV && areApiMocksOn(import.meta.env.VITE_API_MOCKS);
  if (!shouldMockApi) {
    return;
  }
  try {
    const { startApiMocks } = await import('./mocks/browser');
    await startApiMocks();
  } catch (error) {
    console.error('Fanal API mocks could not start', error);
  }
}

const rootElement = document.getElementById(ROOT_ELEMENT_ID);

if (!rootElement) {
  throw new Error(`Missing #${ROOT_ELEMENT_ID} element in index.html`);
}

// The light theme is the default one. Its class sits on <html>, where the global styles expect
// it, so that every page reads the token values of that theme.
document.documentElement.classList.add(lightTheme);

// Sentry starts first, in the background, so that the app does not wait for its SDK. Without
// VITE_SENTRY_DSN, as on a developer's machine, it does not start nor load.
void startErrorTracking({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: getErrorTrackingEnvironment({
    configured: import.meta.env.VITE_SENTRY_ENVIRONMENT,
    mode: import.meta.env.MODE,
  }),
});

await startDevelopmentMocks();

// The app does not wait for the answer: the line comes in the console once the API answers.
void logApiHealth();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
