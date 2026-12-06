import { describe, expect, it, vi } from 'vitest';

import { PICKER_INPUT_TYPES } from '../constants/nativePicker';
import { openNativePicker } from './nativePicker';

interface MakeInputParams {
  /** Type of the input. */
  type?: string;
  /** What `showPicker()` does; `null` leaves it out, as an older browser. */
  showPicker?: (() => void) | null;
}

/** An input of `type` whose `showPicker()` is a spy, jsdom having none. */
function makeInput({ type = 'date', showPicker = vi.fn() }: MakeInputParams = {}) {
  const input = document.createElement('input');
  input.type = type;
  Object.defineProperty(input, 'showPicker', { value: showPicker ?? undefined });
  return input;
}

describe('openNativePicker', () => {
  it.each(PICKER_INPUT_TYPES)('opens the picker of a %s input', (type) => {
    const showPicker = vi.fn();

    expect(openNativePicker(makeInput({ type, showPicker }))).toBe(true);
    expect(showPicker).toHaveBeenCalledTimes(1);
  });

  it.each(['text', 'email', 'password', 'number', 'checkbox', 'file'])(
    'leaves a %s input alone',
    (type) => {
      const showPicker = vi.fn();

      expect(openNativePicker(makeInput({ type, showPicker }))).toBe(false);
      expect(showPicker).not.toHaveBeenCalled();
    },
  );

  it('leaves a disabled or read-only input closed', () => {
    const showPicker = vi.fn();
    const disabled = makeInput({ showPicker });
    disabled.disabled = true;
    const readOnly = makeInput({ showPicker });
    readOnly.readOnly = true;

    expect(openNativePicker(disabled)).toBe(false);
    expect(openNativePicker(readOnly)).toBe(false);
    expect(showPicker).not.toHaveBeenCalled();
  });

  it('does nothing without an input', () => {
    expect(openNativePicker(null)).toBe(false);
    expect(openNativePicker(undefined)).toBe(false);
  });

  it('does nothing in a browser without showPicker()', () => {
    expect(openNativePicker(makeInput({ showPicker: null }))).toBe(false);
  });

  it('ignores a browser that refuses to open the picker', () => {
    const showPicker = vi.fn(() => {
      throw new DOMException('Not allowed', 'NotAllowedError');
    });

    expect(openNativePicker(makeInput({ showPicker }))).toBe(false);
    expect(showPicker).toHaveBeenCalledTimes(1);
  });
});
