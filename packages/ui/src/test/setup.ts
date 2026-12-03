import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Tests import the Vitest helpers explicitly (no globals), so Testing Library cannot register
// its automatic cleanup: unmount the rendered trees after each test here.
afterEach(() => {
  cleanup();
});

// jsdom has no modal dialogs. Open and close them through the `open` attribute, and fire the
// `close` event, as browsers do; the focus trap and the backdrop are left to real browsers.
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
