import { AUTO_RETRY_DELAY_MS } from '../ServerErrorPage/constants';

/** Bytes drawn for an error reference: four, written as two groups of four hex digits. */
export const REFERENCE_BYTE_COUNT = 4;

/** Hex digits in each group of an error reference, such as "7F3A". */
export const REFERENCE_GROUP_LENGTH = 4;

/** Base of the digits of an error reference. */
export const HEX_RADIX = 16;

/** Hex digits of one byte. */
export const HEX_DIGITS_PER_BYTE = 2;

/**
 * How long the app must run without an error after a try for the try to count as a success, in
 * milliseconds. The router first renders a loading state, which fails only later, so a render
 * without an error does not prove the outage is over. An error before this delay belongs to the
 * same outage and adds a failed try; one after it starts a new count. It matches the delay
 * between two automatic tries.
 */
export const RECOVERY_CONFIRMATION_DELAY_MS = AUTO_RETRY_DELAY_MS;
