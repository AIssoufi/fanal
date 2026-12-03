import '@fanal/tokens/fonts';
import '@fanal/ui/global.css';

import { lightTheme } from '@fanal/tokens';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App/App';

/** Id of the element of `index.html` that hosts the React tree. */
const ROOT_ELEMENT_ID = 'root';

const rootElement = document.getElementById(ROOT_ELEMENT_ID);

if (!rootElement) {
  throw new Error(`Missing #${ROOT_ELEMENT_ID} element in index.html`);
}

// The light theme is the default one. Its class sits on <html>, where the global styles expect
// it, so that every page reads the token values of that theme.
document.documentElement.classList.add(lightTheme);

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
