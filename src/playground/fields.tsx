import type { Demo } from './model';
import { dateFields } from './fields-dates';
import { inputFields } from './fields-input';
import { pickerFields } from './fields-picker';
import { selectionFields } from './fields-selection';
import { sliderFields } from './fields-slider';

export const fields: Record<string, Demo> = {
  ...selectionFields,
  ...inputFields,
  ...pickerFields,
  ...sliderFields,
  ...dateFields,
};
