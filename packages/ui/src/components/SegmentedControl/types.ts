/** One option of a segmented control. */
export interface SegmentedOption<Value extends string = string> {
  /** Value given to `onChange` when the option is pressed; unique within the control. */
  value: Value;
  /** Short text of the option, such as "Programmer". */
  label: string;
  /** Whether the option cannot be chosen. */
  disabled?: boolean;
}
