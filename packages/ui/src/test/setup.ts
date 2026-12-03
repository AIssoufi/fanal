import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Tests import the Vitest helpers explicitly (no globals), so Testing Library cannot register
// its automatic cleanup: unmount the rendered trees after each test here.
afterEach(() => {
  cleanup();
});
