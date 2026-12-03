import { afterEach, describe, expect, it, vi } from 'vitest';

import { createErrorReference } from './utils';

/**
 * Makes `crypto.getRandomValues` fill its array with the given bytes.
 *
 * @param bytes Bytes to draw.
 */
function drawBytes(bytes: number[]): void {
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    (array as Uint8Array).set(bytes);
    return array;
  });
}

describe('createErrorReference', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes the drawn bytes as two groups of four uppercase hex digits', () => {
    drawBytes([0x7f, 0x3a, 0x21, 0xc9]);

    expect(createErrorReference()).toBe('7F3A-21C9');
  });

  it('keeps the leading zeros of each byte', () => {
    drawBytes([0, 1, 0x0a, 0]);

    expect(createErrorReference()).toBe('0001-0A00');
  });

  it('writes the largest bytes', () => {
    drawBytes([0xff, 0xff, 0xff, 0xff]);

    expect(createErrorReference()).toBe('FFFF-FFFF');
  });

  it('draws a new reference each time', () => {
    const references = new Set(Array.from({ length: 20 }, () => createErrorReference()));

    expect(references.size).toBe(20);
    references.forEach((reference) => {
      expect(reference).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}$/);
    });
  });
});
