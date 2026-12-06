import { PICKER_INPUT_TYPES } from '../constants/nativePicker';

/**
 * Opens the picker of a date or time input, as a click on its icon does, so that a click
 * anywhere in the field opens it. Does nothing for another input, a disabled or read-only one, or
 * a browser without `showPicker()`; a refusal of the browser, such as in a frame of another
 * origin, is ignored too.
 *
 * @param input The input that was clicked.
 * @returns Whether the picker was asked to open.
 * @example
 * <input type="date" onClick={(event) => openNativePicker(event.currentTarget)} />
 */
export function openNativePicker(input: HTMLInputElement | null | undefined): boolean {
  if (!input) {
    return false;
  }
  const hasPicker = PICKER_INPUT_TYPES.includes(input.type);
  const isEditable = !input.disabled && !input.readOnly;
  const canShowPicker = typeof input.showPicker === 'function';
  if (!hasPicker || !isEditable || !canShowPicker) {
    return false;
  }
  try {
    input.showPicker();
    return true;
  } catch {
    return false;
  }
}
