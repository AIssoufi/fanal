import { describe, expect, it } from 'vitest';

import { isEmptyNode } from './nodes';

describe('isEmptyNode', () => {
  it.each([undefined, null, true, false, ''])('finds %j empty', (node) => {
    expect(isEmptyNode(node)).toBe(true);
  });

  it.each(['Europe/Paris', ' ', 0, Number.NaN])('finds %j not empty', (node) => {
    expect(isEmptyNode(node)).toBe(false);
  });
});
