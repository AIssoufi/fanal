import type { ReactNode } from 'react';

/**
 * Tells whether a React node renders nothing, so that no empty wrapper is drawn around it.
 *
 * @param node Any React node.
 * @returns `true` for `undefined`, `null`, a boolean and an empty string.
 */
export function isEmptyNode(node: ReactNode): boolean {
  return node === undefined || node === null || typeof node === 'boolean' || node === '';
}
