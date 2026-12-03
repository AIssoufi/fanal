import {
  HEX_DIGITS_PER_BYTE,
  HEX_RADIX,
  REFERENCE_BYTE_COUNT,
  REFERENCE_GROUP_LENGTH,
} from './constants';

/**
 * Draws a short reference for an error, such as "7F3A-21C9", that the user can read out to the
 * support and that the error log carries too.
 *
 * @returns Eight random uppercase hex digits, in two groups of four.
 */
export function createErrorReference(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(REFERENCE_BYTE_COUNT));
  const digits = [...bytes]
    .map((byte) => byte.toString(HEX_RADIX).padStart(HEX_DIGITS_PER_BYTE, '0'))
    .join('')
    .toUpperCase();
  return `${digits.slice(0, REFERENCE_GROUP_LENGTH)}-${digits.slice(REFERENCE_GROUP_LENGTH)}`;
}
