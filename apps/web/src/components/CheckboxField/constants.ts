/** Text sizes of the label of a check box: a choice, a longer text, or a setting of a list. */
export const CHECKBOX_FIELD_SIZES = ['body', 'small', 'label'] as const;

/** Text size of the label of a check box. */
export type CheckboxFieldSize = (typeof CHECKBOX_FIELD_SIZES)[number];
