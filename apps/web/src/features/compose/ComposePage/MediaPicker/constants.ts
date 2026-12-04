import type { SegmentedOption } from '@fanal/ui';

import { MEDIA_PICKER_TEXTS } from '../../constants/texts';
import type { MediaPickerTab } from './types';

/** Tabs of the dialog, in the order of the MediaPicker mockup. */
export const MEDIA_PICKER_TABS = [
  { value: 'library', label: MEDIA_PICKER_TEXTS.library },
  { value: 'upload', label: MEDIA_PICKER_TEXTS.upload },
] as const satisfies readonly SegmentedOption<MediaPickerTab>[];

/** Columns of the library on a phone, where four media would be too small to tell apart. */
export const NARROW_LIBRARY_COLUMNS = 2;

/** Columns of the library from a tablet on, from the MediaPicker mockup. */
export const WIDE_LIBRARY_COLUMNS = 4;
