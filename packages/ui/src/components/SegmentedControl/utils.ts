import type { SegmentedOption } from './types';

/**
 * Tells whether a value is a usable option: an object with a text value and a text label.
 *
 * @param option Any value, such as an item of a list built from API data.
 * @returns `true` when the option can be drawn.
 */
export function isSegmentedOption(option: unknown): option is SegmentedOption {
  if (typeof option !== 'object' || option === null) {
    return false;
  }
  const { value, label } = option as Partial<Record<keyof SegmentedOption, unknown>>;
  return typeof value === 'string' && typeof label === 'string';
}

/**
 * Keeps the usable options of a list, once per value, in their first order.
 *
 * @param options Any value; a value that is not a list gives an empty list.
 * @returns The options to draw.
 */
export function getUniqueOptions<Value extends string>(options: unknown): SegmentedOption<Value>[] {
  if (!Array.isArray(options)) {
    return [];
  }
  const seenValues = new Set<string>();
  return options.filter((option): option is SegmentedOption<Value> => {
    const isNewOption = isSegmentedOption(option) && !seenValues.has(option.value);
    if (isNewOption) {
      seenValues.add(option.value);
    }
    return isNewOption;
  });
}
