import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App/App';

/** Id of the element of `index.html` that hosts the React tree. */
const ROOT_ELEMENT_ID = 'root';

const rootElement = document.getElementById(ROOT_ELEMENT_ID);

if (!rootElement) {
  throw new Error(`Missing #${ROOT_ELEMENT_ID} element in index.html`);
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
